-- A move of the script's is a state of the boss's, with one function that goes on for as
-- long as it needs: each frame it runs until it has to wait.
local function actor(boss, body)
    local me = rawget(body, "mirageMe")
    if not me then
        me = setmetatable({boss = boss, body = body, handle = body.myHandle, motions = {}, undo = {},
            owned = {}, dice = 0, frames = 1}, Me)
        rawset(body, "mirageMe", me)
    end
    me.handle, me.target = body.myHandle, body.targetHandle
    return me
end

local function clean(me)
    for _, what in ipairs({"movement", "speed", "vanished", "untouchable", "unstoppable", "floating",
                           "place"}) do
        undo(me, what)
    end
    tend(me, "move")
    me.thread, me.marks, me.body.mirageMarks = nil, nil, 0
end

local start, state_of   -- Below.

local function move_state(boss, name, action)
    return {
        OnBeginState = function(body)
            -- (The game answers a guest with the host's.)
            body.targetHandle = Enemy.SearchAttackEntity(body.myHandle, SEARCH_TYPE_NEAR)
            local me = actor(boss, body)
            me.thread, me.next_move, me.has_played = coroutine.create(action), nil, false
            me.marks, me.alone, body.mirageMarks = 0, false, 0
            me.dice = ((body.change_count or 0) * 257 + 13) % 65537
            luck(me)
            luck(me)
            Entity.ClearSpeed(body.myHandle)
        end,
        OnUpdate = function(body)
            local me = actor(boss, body)
            if not me.thread then
                return   -- Over: a guest waits here for the host's next one.
            end
            me.frames = Entity.GetFrameRate(body.myHandle)
            local ran, problem = coroutine.resume(me.thread, me)
            if not ran then
                report(boss, 'the move "' .. name .. '": ' .. tostring(problem))
            end
            if ran and coroutine.status(me.thread) ~= "dead" then
                return
            end
            local following = me.next_move
            clean(me)
            if following and is_host(body) and state_of(boss, body, following) then
                start(boss, body, following)
            else
                if following and not state_of(boss, body, following) then
                    report(boss, 'there is no move "' .. tostring(following) .. '"')
                end
                if boss.known.ready then
                    boss.known.ready(body, boss.idle)
                end
                body:GotoState(boss.idle)
            end
        end,
        OnEndState = function(body)
            clean(actor(boss, body))
        end,
    }
end

-- Which move, and when.

-- The state of a move: one of the script's, one of the boss's by its plain name, or a state
-- of its own script by the name it has there.
state_of = function(boss, body, name)
    local known = boss.known
    local state = boss.moves[name] and "Move " .. name or known.attacks[name] or known.answers[name] or name
    return body.states[state] ~= nil and state or nil
end

start = function(boss, body, name)
    local state = state_of(boss, body, name)
    if not state then
        return false
    end
    if boss.known.ready then
        boss.known.ready(body, state)
    end
    body.mirageRested, body.mirageLast = 0, name
    body.mirageChosen = true
    body:GotoState(state)
    body.mirageChosen = false
    return true
end

-- What comes with less health: a phase that starts with a move, and boss.at_health.
local function look_at_health(boss, body)
    local health = Enemy.GetHp(body.myHandle) / Enemy.GetHpMax(body.myHandle) * EVERYTHING
    body.mirageSeen = body.mirageSeen or {}
    for _, event in ipairs(boss.events) do
        if health <= event.from and not body.mirageSeen[event] then
            body.mirageSeen[event] = true
            body.mirageWaiting = body.mirageWaiting or {}
            table.insert(body.mirageWaiting, event.move)
        end
    end
end

local function phase_now(boss, body)
    local health = Enemy.GetHp(body.myHandle) / Enemy.GetHpMax(body.myHandle) * EVERYTHING
    local now
    for _, phase in ipairs(boss.phases) do   -- From the most health to the least.
        if health <= phase.from or now == nil then
            now = phase
        end
    end
    return now
end

-- The next move: what waits its turn, or one of the phase's, by how often each and by how
-- far the player is. Not the last one again, unless it is the only one.
local function choose(boss, body)
    look_at_health(boss, body)
    local waiting = body.mirageWaiting
    if waiting and waiting[1] then
        return table.remove(waiting, 1)
    end
    local phase = phase_now(boss, body)
    if not phase then
        return nil
    end
    local distance = has_target(body) and Entity.CalcDistanceXZ(body.myHandle, body.targetHandle) or 0
    local function among(fits)
        local total, chosen = 0, nil
        for _, move in ipairs(phase.moves) do
            if fits(move) then
                total = total + move.weight
                if Script.Random() * total < move.weight then
                    chosen = move.name
                end
            end
        end
        return chosen
    end
    local function near_enough(move)
        return distance >= move.farther_than and distance <= move.closer_than
    end
    return among(function(move) return near_enough(move) and move.name ~= body.mirageLast end)
        or among(near_enough) or among(function() return true end)
end
