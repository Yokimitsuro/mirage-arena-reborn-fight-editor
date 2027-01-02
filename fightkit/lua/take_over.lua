-- The script's part put into the boss's own class.
local ONLINE_HEALTH = 3   -- The story's bosses were made for one player.

local function take_over(boss, class)
    local known, states = boss.known, class.states
    local attacks, answers, quiet = set_of(known.attacks), set_of(known.answers), set_of(known.quiet)
    -- In the order in which the script gave them: the room tells a state by its place.
    for _, name in ipairs(boss.move_names) do
        states["Move " .. name] = move_state(boss, name, boss.moves[name])
        attacks["Move " .. name] = true
    end
    for _, phase in ipairs(boss.phases) do
        for _, move in ipairs(phase.moves) do
            if not state_of(boss, class, move.name) then
                report(boss, 'a phase has "' .. move.name .. '", which is no move of this boss')
                move.weight = 0
            end
        end
    end

    -- The boss decides when to attack, as it always does, and the script says with what.
    local goto_state = class.GotoState
    function class.GotoState(body, name, ...)
        if #boss.phases == 0 or not attacks[name] or body.mirageChosen or attacks[body:GetState()] or
            not is_host(body) then
            return goto_state(body, name, ...)
        end
        if boss.rest and (body.mirageRested or 0) < boss.rest * FRAMES then
            if known.ready then
                known.ready(body, boss.idle)
            end
            return body:GetState() ~= boss.idle and goto_state(body, boss.idle) or nil
        end
        local choice = choose(boss, body)
        if not choice or not start(boss, body, choice) then
            return goto_state(body, name, ...)
        end
    end

    -- With boss.rest, the script says when too.
    local update = class.OnUpdate
    function class.OnUpdate(body, ...)
        update(body, ...)
        if not is_host(body) then
            return
        end
        local state = body:GetState()
        if attacks[state] then
            body.mirageRested = 0
            return
        end
        body.mirageRested = (body.mirageRested or 0) + Entity.GetFrameRate(body.myHandle)
        if not quiet[state] then
            return
        end
        look_at_health(boss, body)
        local waits = body.mirageWaiting and body.mirageWaiting[1]
        local rested = boss.rest and body.mirageRested >= boss.rest * FRAMES
        if (waits or (rested and #boss.phases > 0)) and has_target(body) and not Enemy.IsStop(body.myHandle) then
            local choice = choose(boss, body)
            if choice then
                start(boss, body, choice)
            end
        end
    end

    local init = class.OnInit
    function class.OnInit(body, handle, ...)
        if boss.health then
            body.onlineHpScaled = true   -- Not three times the script's (EraqusPatch.lua).
        end
        init(body, handle, ...)
        if boss.problem then
            report(boss, boss.problem)
        end
        if boss.health then
            Enemy.InitHP(handle, boss.health)
        elseif known.more_health and Entity.HasNetGameHandle(handle) then
            Enemy.InitHP(handle, Enemy.GetHpMax(handle) * ONLINE_HEALTH)
        end
    end

    -- A hit cut a move of the script's short: from the start again, as any other.
    local recovered = class.OnReturnDamage
    if recovered then
        function class.OnReturnDamage(body, ...)
            if string.sub(tostring(body:GetState()), 1, 5) == "Move " then
                if known.ready then
                    known.ready(body, boss.idle)
                end
                return body:GotoState(boss.idle)
            end
            return recovered(body, ...)
        end
    end

    -- Whoever hits it: the host's own hits come by OnDamageBefore, and the others' are told
    -- to the host by OnReflect (answer_guests, above).
    local before, reflect = class.OnDamageBefore, class.OnReflect
    local function answered(body, strong)
        if not is_host(body) or attacks[body:GetState()] then
            return false
        end
        local ran, move, blocks = pcall(boss.hit_answer, actor(boss, body), {strong = strong})
        if not ran then
            report(boss, "boss.when_hit: " .. tostring(move))
            return false
        end
        return move and start(boss, body, move), blocks
    end
    if boss.hit_answer and before then
        function class.OnDamageBefore(body, kind, ...)
            local moved, blocks = answered(body, kind ~= ATK_KIND_DMG_SMALL and kind ~= ATK_KIND_DMG_BIG)
            if moved then
                return blocks and 1 or 0
            end
            return before(body, kind, ...)
        end
    end
    if boss.hit_answer and reflect then
        function class.OnReflect(body, how, ...)
            if (how == GUEST_HIT or how == GUEST_HEAVY) and answered(body, how == GUEST_HEAVY) then
                return 1
            end
            return reflect(body, how, ...)
        end
    end
end
