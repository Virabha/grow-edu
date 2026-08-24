local http = require "net.http";
local json = require "util.json";
local hashes = require "util.hashes";
local jid = require "util.jid";
local timer = require "util.timer";

local endpoint = module:get_option_string("groedu_attendance_url");
local secret = module:get_option_string("groedu_attendance_secret");
local retry_delays = { 2, 10, 30 };

if not endpoint or not secret then
    module:log("warn", "groedu_attendance disabled: set groedu_attendance_url and groedu_attendance_secret");
    return;
end

local function context_user_id(occupant, session)
    if session and session.jitsi_meet_context_user and session.jitsi_meet_context_user.id then
        return session.jitsi_meet_context_user.id;
    end
    if occupant and occupant.sessions then
        for _, presence_session in pairs(occupant.sessions) do
            local ctx = presence_session and presence_session.jitsi_meet_context_user;
            if ctx and ctx.id then
                return ctx.id;
            end
        end
    end
    return nil;
end

local function deliver(payload, attempt)
    local body = json.encode(payload);
    local signature = hashes.hmac_sha256(secret, body, true);

    http.request(endpoint, {
        method = "POST";
        body = body;
        headers = {
            ["Content-Type"] = "application/json";
            ["X-Groedu-Signature"] = signature;
        };
    }, function (response_body, code)
        if code >= 200 and code < 300 then
            return;
        end

        local delay = retry_delays[attempt];
        if not delay then
            module:log("error", "groedu_attendance gave up for room %s after %d attempts (last code %s)",
                payload.room, attempt, tostring(code));
            return;
        end

        module:log("warn", "groedu_attendance %s for room %s failed with %s; retrying in %ds",
            payload.event, payload.room, tostring(code), delay);
        timer.add_task(delay, function ()
            deliver(payload, attempt + 1);
            return nil;
        end);
    end);
end

local function report(event_name, room, occupant, session)
    local room_node = jid.node(room.jid);
    if not room_node then
        return;
    end

    local user_id = context_user_id(occupant, session);
    if not user_id then
        module:log("debug", "groedu_attendance skipping untokened occupant in %s", room_node);
        return;
    end

    deliver({
        event = event_name;
        room = room_node;
        userId = user_id;
        timestamp = math.floor(os.time());
    }, 1);
end

module:hook("muc-occupant-joined", function (event)
    report("occupant-joined", event.room, event.occupant, event.origin);
end);

module:hook("muc-occupant-left", function (event)
    report("occupant-left", event.room, event.occupant, event.origin);
end);

module:log("info", "groedu_attendance reporting to %s", endpoint);
