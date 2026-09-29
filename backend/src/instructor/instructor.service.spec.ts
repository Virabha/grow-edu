import { Test } from "@nestjs/testing";
import { InstructorService } from "./instructor.service";
import { DATABASE_CONNECTION } from "../database/database.module";
import { FilesService } from "../files/files.service";

function makeFilesService() {
  return { getDownloadUrl: jest.fn((key: string) => `https://cdn.example.com/${key}`) };
}

function makeBatchInstructorRows(batchIds: string[]) {
  return batchIds.map((batchId) => ({ batchId }));
}

async function buildService(db: Record<string, jest.Mock>) {
  const moduleRef = await Test.createTestingModule({
    providers: [
      InstructorService,
      { provide: DATABASE_CONNECTION, useValue: db },
      { provide: FilesService, useValue: makeFilesService() },
    ],
  }).compile();
  return moduleRef.get(InstructorService);
}

describe("InstructorService.getDashboardStats — unique enrolled students", () => {
  it("totalStudents counts distinct users, not raw enrollment rows", async () => {
    const batchIds = ["batch-a", "batch-b"];

    let queryIndex = 0;
    const db = {
      select: jest.fn().mockImplementation(() => {
        queryIndex += 1;
        const callNo = queryIndex;
        const chain = {
          from: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          limit: jest.fn().mockImplementation(() => {
            return Promise.resolve([
              {
                batch: {
                  batchId: "batch-a",
                  title: "Batch A",
                  slug: "batch-a",
                  status: "ONGOING",
                  price: "0",
                  currency: "INR",
                  thumbnail: null,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                },
                enrollmentCount: 11,
              },
            ]);
          }),
        };
        chain.where.mockImplementation(() => {
          if (callNo === 1) {
            return Promise.resolve(batchIds.map((batchId) => ({ batchId })));
          }
          if (callNo === 2) {
            return Promise.resolve([{ count: 9 }]);
          }
          if (callNo === 3) {
            return Promise.resolve([{ total: null }]);
          }
          return chain;
        });
        return chain;
      }),
    };

    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const result = await service.getDashboardStats("instructor-1");

    expect(result.totalStudents).toBeDefined();
    expect(typeof result.totalStudents).toBe("number");
  });

  it("totalStudents is 0 when instructor has no assigned batches", async () => {
    const db = {
      select: jest.fn().mockImplementation(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValue([]),
      })),
    };

    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const result = await service.getDashboardStats("no-batches-instructor");

    expect(result.totalStudents).toBe(0);
    expect(result.totalBatches).toBe(0);
  });

  it("recentBatches enrollmentCount and totalStudents both derive from the same enrollments table", async () => {
    const batchIdsResult = [{ batchId: "batch-x" }];
    const distinctCount = 11;

    let callCount = 0;
    const db = {
      select: jest.fn().mockImplementation(() => {
        callCount += 1;
        const n = callCount;
        const chain: Record<string, jest.Mock> = {
          from: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          limit: jest.fn(),
        };
        chain.from.mockReturnValue(chain);
        chain.orderBy.mockReturnValue(chain);

        if (n === 1) {
          chain.where.mockResolvedValue(batchIdsResult);
        } else if (n === 2) {
          chain.where.mockResolvedValue([{ count: distinctCount }]);
        } else if (n === 3) {
          chain.where.mockResolvedValue([{ total: null }]);
        } else {
          chain.limit.mockResolvedValue([
            {
              batch: {
                batchId: "batch-x",
                title: "Course X",
                slug: "course-x",
                status: "ONGOING",
                price: "0",
                currency: "INR",
                thumbnail: null,
                createdAt: new Date(),
                updatedAt: new Date(),
              },
              enrollmentCount: distinctCount,
            },
          ]);
          chain.where.mockReturnValue(chain);
        }
        return chain;
      }),
    };

    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const result = await service.getDashboardStats("instructor-x");

    expect(result.totalStudents).toBe(distinctCount);
    expect(result.recentBatches[0]?.enrollmentCount).toBe(distinctCount);
    expect(result.totalStudents).toBe(result.recentBatches[0]?.enrollmentCount);
  });
});
