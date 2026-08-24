export type BlockFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'boolean'
  | 'image'
  | 'list'
  | 'repeater';

export interface BlockItemFieldSpec {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'image';
  placeholder?: string;
}

export interface BlockFieldSpec {
  key: string;
  label: string;
  type: BlockFieldType;
  help?: string;
  placeholder?: string;
  /** Required for `repeater` fields — the shape of one row. */
  itemFields?: BlockItemFieldSpec[];
}

export type BlockScalar = string | number | boolean | null;
export type BlockRow = Record<string, BlockScalar>;
export type BlockValue = BlockScalar | string[] | BlockRow[];

export interface BlockDefinition {
  meta: { title: string; description: string };
  fields: BlockFieldSpec[];
  defaults: Record<string, BlockValue>;
}

export interface BlockResponse {
  key: string;
  meta: { title: string; description: string };
  fields: BlockFieldSpec[];
  values: Record<string, BlockValue>;
}
