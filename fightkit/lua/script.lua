-- "boss": what the script talks to.

-- boss.phase(...) and boss:phase(...) are the same.
local function of_boss(boss, action)
    return function(first, ...)
        if first == boss then
            return action(...)
        end
        return action(first, ...)
    end
end

local function check(condition, text)
    if not condition then
        error(text, 4)
    end
end

local function new_boss(name, file)
    local boss = {name = name, file = file, told = {}, moves = {}, move_names = {}, phases = {},
        events = {}, motions = {}, shots = {}, plays = {}, effects = {}, idle = "Idling", walk_speed = 3, keeps_at = 5}

    -- boss.move("Storm", function(me) ... end)
    boss.move = of_boss(boss, function(move, action)
        check(type(move) == "string" and type(action) == "function",
            'boss.move is boss.move("Name", function(me) ... end)')
        check(not boss.moves[move], 'there are two moves called "' .. tostring(move) .. '"')
        boss.moves[move] = action
        boss.move_names[#boss.move_names + 1] = move
    end)

    -- boss.phase(50, {combo = 3, rush = {weight = 2, farther_than = 6}, Storm = 1,
    --                 starts_with = "Storm"})
    -- From half the health on. The numbers say how often each move, next to the others.
    boss.phase = of_boss(boss, function(from, moves)
        check(type(from) == "number" and from > 0 and from <= EVERYTHING and type(moves) == "table",
            "boss.phase is boss.phase(health in hundredths, { moves })")
        local phase, names = {from = from, moves = {}}, {}
        for move, how in pairs(moves) do
            if move == "starts_with" then
                boss.events[#boss.events + 1] = {from = from, move = how}
            else
                check(type(move) == "string", "each move of a phase is name = number")
                names[#names + 1] = move
            end
        end
        table.sort(names)
        for _, move in ipairs(names) do
            local how = moves[move]
            how = type(how) == "number" and {weight = how} or how
            check(type(how) == "table", '"' .. move .. '": a number says how often')
            phase.moves[#phase.moves + 1] = {name = move, weight = how.weight or 1,
                farther_than = how.farther_than or 0, closer_than = how.closer_than or 1000}
        end
        check(#phase.moves > 0, "a phase needs a move")
        boss.phases[#boss.phases + 1] = phase
        table.sort(boss.phases, function(a, b) return a.from > b.from end)
    end)

    -- boss.at_health(25, "Storm"): once, when it gets there.
    boss.at_health = of_boss(boss, function(from, move)
        check(type(from) == "number" and type(move) == "string",
            'boss.at_health is boss.at_health(health in hundredths, "move")')
        boss.events[#boss.events + 1] = {from = from, move = move}
    end)

    -- boss.when_hit(function(me, hit) if hit.strong and me:chance(30) then return "Storm" end end)
    -- The move it answers with, if any; with a true after it, the hit does nothing.
    boss.when_hit = of_boss(boss, function(action)
        check(type(action) == "function", "boss.when_hit is boss.when_hit(function(me, hit) ... end)")
        boss.hit_answer = action
    end)

    -- boss.entrance(function(me) me:wait(2) me:play_and_wait("combo") end)
    -- From the first frame of the scene that presents it until the battle starts.
    boss.entrance = of_boss(boss, function(action)
        check(type(action) == "function", "boss.entrance is boss.entrance(function(me) ... end)")
        boss.entering = action
    end)
    return boss
end

-- What is known of a boss: the game's own, or the one that a mod's was copied from.
local function what_is_known(boss, class)
    local known = Fight.bosses[boss.name]
    for _, one in pairs(known and {} or Fight.bosses) do
        local same = true
        for _, state in pairs(one.attacks) do
            same = same and class.states[state] ~= nil
        end
        known = same and one or known
    end
    if known and known.mend and not rawget(class, "bbsOnlineHold") then
        known.mend(class.states, class)
    end
    if known and (known.places or known.from_home or known.without or known.goes_for_everybody) then
        give_home(known, class)
    end
    known = known or {}
    boss.idle = known.idle or "Idling"
    boss.voices = boss.voices or known.voices
    boss.known = {attacks = known.attacks or {}, answers = known.answers or {}, idle = boss.idle,
        quiet = known.quiet or {"Idling"}, parts = known.parts or {}, ready = known.ready,
        more_health = known.more_health, tells = known.tells, hears = known.hears,
        waits_in = known.waits_in}
    for _, kind in ipairs({"motions", "shots"}) do
        for name, value in pairs(known[kind] or {}) do
            if boss[kind][name] == nil then
                boss[kind][name] = value
            end
        end
    end
    if not known.attacks and not boss.rest then
        boss.rest = 2   -- Nothing says when such a boss attacks.
    end
end
