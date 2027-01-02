-- What the script of a boss can say. A fight's text names the script of a boss:
--
--     round: Master Eraqus
--     script Master Eraqus: my_eraqus.lua
--
-- and that file, beside the text, tells how the boss fights:
--
--     boss.health = 3000
--     boss.rest = 2                                  -- seconds between his moves
--
--     boss.phase(100, { combo = 3, rush = 2 })       -- from full health: how often each
--     boss.phase(50, { combo = 1, Storm = 2 })       -- from half of it on
--
--     boss.move("Storm", function(me)                -- a move of your own
--         me:vanish()
--         me:wait(1)
--         me:appear_behind_player()
--         me:play_and_wait("combo")
--     end)
--
--     boss.entrance(function(me)                     -- while the scene presents him
--         me:wait(1)
--         me:play_and_wait("guard")
--     end)
--
-- The game runs this file first, then the boss's own script and then the fight's. Everybody
-- in a room runs all three. One of them, the host, chooses the moves; the others are told
-- which one it is and play it too. That is why a move asks for its luck with me:chance and
-- me:pick, which give the same to everybody, and never with the game's own dice.
--
-- For a boss that the mod brings, lua/<boss>.lub may be left with only a comment: then all
-- there is of it is said here. Or it may be a whole script of yours, in the game's own way.
-- If it knows how to play with others by itself, it says so and this file leaves it alone:
--
--     my_boss.plays_online = true      -- in its class
--
-- This is the library from above: each "--@part" is a file of the folder lua beside this, and what one
-- of them has the next ones use. What a move can ask of its boss, me:..., is in lua/me; what the bosses of
-- the game know how to do, in lua/bosses and lua/rooms; and all of boss..., in lua/script.lua.
if not MirageFight then
MirageFight = {}
local Fight = MirageFight

local FRAMES = 60             -- What the game counts time in, a second.
local EVERYTHING = 100        -- Health is a share of the whole, in hundredths.

--@ONLINE@

--@part shared

-- ---------------------------------------------------------------------------------------
-- The bosses of the game: a plain name for each thing their own scripts know how to do.
--
--   attacks   what the fight's script may choose. The boss is made to do it, its own way.
--   answers   what it does when it is hit. It may be chosen too, but it goes on using them.
--   quiet     the states in which it only walks about: from them it may start a move.
--   idle      the state that a move ends in.
--   motions   its animations.
--   shots     what it throws, for me:shoot.
--   parts     where its script keeps what goes with it (a keyblade), to vanish together.
--   ready     what its script expects to find when a move starts.
-- ---------------------------------------------------------------------------------------
Fight.bosses = {}

--@part bosses/masters
--@part bosses/secret
--@part bosses/between_moves
--@part bosses/vanitas
--@part bosses/terra_xehanort
--@part bosses/braig
--@part bosses/dark_hide
--@part bosses/olympus
--@part bosses/maleficent
--@part bosses/neverland
--@part bosses/gantu
--@part bosses/unversed

-- Those who fight only in their own room.
--@part rooms/shared
--@part rooms/dragon
--@part rooms/magic_mirror
--@part rooms/lucifer
--@part rooms/crocodile
--@part rooms/experiment_221

-- What the mod mends in his own script, for a copy of him with another name.
--@ERAQUS@

--@part small_things
--@part home

-- What a move can ask of its boss.
--@part me/init
--@part me/in_step
--@part me/time_and_animations
--@part me/places
--@part me/sight
--@part me/effects
--@part me/attacks
--@part me/more

-- The moves, and the boss that has them.
--@part moves
--@part entrance
--@part new_class
--@part take_over
--@part script
--@part enemies

local function prepare(boss, class)
    if rawget(class, "mirageFight") or needs_nothing(boss, class) then
        return
    end
    rawset(class, "mirageFight", true)
    if next(boss.effects) and class.OnUpdate then
        mind_effects(boss, class)
    end
    if rawget(class, "plays_online") or class.states == nil or class.GotoState == nil then
        take_part(boss, class)
        return
    end
    what_is_known(boss, class)
    -- Of the online part, above: what every boss of the story needs with other players.
    hold_when_lost(class, boss.idle)
    answer_guests(class)
    follow_host(class)
    counts_marks(class, boss.known)
    can_be_aimed_at(class, boss.known.waits_in)
    rises_with_the_host(class)
    comes_in_the_dark(class)
    take_over(boss, class)
    take_part(boss, class)
end

-- ---------------------------------------------------------------------------------------
-- The client calls these two around the boss's own script. Where two bosses of the fight have the
-- same one, it opens both before it and closes both after it, the last one first.
-- ---------------------------------------------------------------------------------------
local register = EntityFactory.Add
local opened = {}
local has_its_own = {}   -- The names whose own script has been run.

function Fight.open(name, file, map)
    Fight.map = map
    local boss, before = new_boss(name, file), EntityFactory.Add
    opened[#opened + 1] = boss
    has_its_own[name] = true
    function EntityFactory.Add(factory, entity, create)
        -- The first one to give a name keeps it, and each round runs the scripts again: what a boss
        -- makes would be of the script of the round before, which knows nothing of this one. And
        -- Terra-Xehanort's gives the name of his last form too, which has a script of its own.
        if entity == name or not has_its_own[entity] then
            factory[entity] = nil
        end
        if entity ~= name then
            return before(factory, entity, create)
        end
        boss.has_script = true
        return register(factory, entity, function(...)
            local body = create(...)
            local meta = body and getmetatable(body)
            local class = meta and meta.__index
            if type(class) == "table" then
                prepare(boss, class)
            end
            return body
        end)
    end
end

-- plays: {{60, "combo"}, ...}, what the scene has it do and in which frame; and true after it, if
-- it goes where that takes it. effects: the file of each of the fight's, by its name.
function Fight.close(script, plays, effects)
    local boss = table.remove(opened)
    EntityFactory.Add = register
    if script and script ~= "" then
        local chunk, problem = loadstring(script, "=" .. boss.file)
        local ran = chunk ~= nil
        if chunk then
            local words = setmetatable({boss = boss}, {__index = _G})
            setfenv(chunk, words)
            ran, problem = pcall(chunk)
        end
        if not ran then
            -- The boss fights as the game made it, and the log says why.
            local fresh = new_boss(boss.name, boss.file)
            for key in pairs(boss) do
                if key ~= "has_script" then
                    boss[key] = nil
                end
            end
            for key, value in pairs(fresh) do
                boss[key] = value
            end
            boss.problem = tostring(problem)
        end
    end
    boss.plays, boss.effects = plays or {}, effects or {}
    if not boss.has_script then
        local class = new_class(boss)
        register(EntityFactory, boss.name, function()
            local body = setmetatable({}, class)
            prepare(boss, class)
            return body
        end)
    end
end
end
