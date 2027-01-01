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
if not MirageFight then
MirageFight = {}
local Fight = MirageFight

local FRAMES = 60             -- What the game counts time in, a second.
local EVERYTHING = 100        -- Health is a share of the whole, in hundredths.

--@ONLINE@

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

Fight.bosses.b20ex00 = {      -- Master Eraqus
    attacks = {
        combo = "SuccessionAttack", rush = "RushAttack", behind_you = "Itusen",
        light_balls = "Oboro", keyblade_ring = "Kasumi", spinning_keyblades = "Nichirin",
        burning_keyblades = "Guren",
    },
    answers = {guard = "Guard", counter = "Kagerou", step_back = "Flee"},
    quiet = {"Idling", "Wander", "MoveToCenter"},
    idle = "Idling",
    motions = {
        idle = "010", walk = "030", walk_back = "031", walk_left = "032", walk_right = "033",
        run = "040", run_left = "041", run_right = "042", combo = "300", rush = "310", guard = "410",
    },
    shots = {
        light_ball = {effect = "B015_OBO_00_0", hit = "B015_HIT_02_0", attack = 3},
        keyblade = {effect = "B015_KAS_00_0", hit = "B015_HIT_03_0", attack = 4, size = 0.3},
    },
    voices = 107,
    ready = function(self)
        self.stack:clear()
        self.stack:push("Wander")
        self.stack:push("Idling")
    end,
}

Fight.bosses.b40ex00 = {      -- Master Xehanort
    attacks = {
        combo = "Attack0", spinning_slashes = "Attack1", rising_ground = "RisingGround",
        thundaga = "Thundaga", blizzaga = "Blizzaga", blade_tornado = "BladeTornado",
    },
    answers = {warp = "Warp"},
    quiet = {"Idling", "Move"},
    idle = "Idling",
    motions = {idle = "010", walk = "030"},
    shots = {
        blizzaga = {effect = "B25_BLZ_BLT0_0", hit = "B25_BLZ_HIT0_0", attack = 7, size = 0.75},
        freeze = {effect = "B25_FRZ_BLT0_0", hit = "B25_FRZ_HIT0_0", attack = 2},
    },
    ready = function(self, state)
        -- After it he walks about, and does not go for the same one again.
        self.AttackPattern, self.AttackParam, self.AttackPatternLoop, self.StateParam = 1, 0, 2, 0
        if state == "Idling" then
            self.StateParam = 1
        end
    end,
    more_health = true,
}

Fight.bosses.b12ex00 = {      -- The Vanitas Remnant
    attacks = {
        combo = "SuccessionAttack", thrown_blades = "DisCharge", dark_firaga = "DarkFiraga",
        dark_thundaga = "DarkThundaga", dark_splicer = "DarkSplicer1", dark_axis = "DarkAxis",
        dark_cannon = "DarkCannon", falling_strike = "WarpAttack2", shadow_dive = "ShadowDiving",
        clone_burst = "CloneBurst", dark_fang = "DarkFang", spinning_rush = "SpinRushAttack",
    },
    answers = {guard = "Defense", feint = "Feint", cartwheel = "Cartwheel", jump_back = "BackhandsSpringJump"},
    quiet = {"Idling", "Search1", "Search2", "TargetMove", "TargetLastRecordedPosMove", "Wander"},
    idle = "Idling",
    motions = {idle = "010", run = "040", combo = "300"},
    shots = {
        dark_firaga = {effect = "b032_DFG_BLT0_0", hit = "b032_DFG_HIT0_0", attack = 11},
        dark_shot = {effect = "b032_SDD_BLT0_0", hit = "B032_DFG_HIT0_0", attack = 20, size = 0.3},
    },
    voices = 105,
    ready = function(self)
        self.stack:clear()
        self.stack:push("Idling")
    end,
}

Fight.bosses.b01ex00 = {      -- The Unknown
    attacks = {
        combo = "KonbAttack", dancing_combo = "DansingAttack", rush = "RashAttack",
        cross_blades = "CrossAttack", whip = "Whip_Rush", lasers = "Random_Laser",
        bind = "Restraint_Death", photon_charge = "Photoncharge", vanish = "Banishu",
        mega_flare = "MegaFlare", rising_storm = "RaisingStorm", meteor = "Meteor", tornado = "Tornado",
        stop_time = "TimeSlip",
    },
    answers = {guard = "Guard", warp = "OutMoveWorp"},
    quiet = {"BattleIdling", "MoveCheck", "Approache"},
    idle = "BattleIdling",
    motions = {idle = "011", walk = "030", run = "040"},
    shots = {
        mega_flare = {effect = "M_HI_MEF_BLT0_0", hit = "M_HI_MEF_HIT0_0", file = "m_hi_mef_00", attack = 6},
        meteor = {effect = "M_HI_MET_BLT0_0", hit = "M_HI_MET_HIT1_0", file = "m_hi_met_00", attack = 8},
    },
    ready = function(self, state)
        self.stack:clear()
        self.stack:push("BattleIdling")
        self:SetNextAttackID(state)
    end,
}

-- The rest of the story's. What each of them does next is in a list of its own, or nowhere: after
-- a move that the script asked for, they wait as they do after one of theirs.
local function empties_its_list(self)
    self.stack:clear()
    self.stack:push("Idling")
end

Fight.bosses.b10ex00 = {      -- Vanitas
    attacks = {
        combo = "SuccessionAttack1", second_combo = "SuccessionAttack2", dark_firaga = "DarkFiraga",
        dark_thundaga = "DarkThundaga", shadow_dive = "ShadowDiving",
        falling_strike = "WarpAttack1", dark_cannon = "WarpAttack2",
    },
    answers = {cartwheel = "Cartwheel", jump_back = "BackhandsSpringJump", warp = "Warp1"},
    quiet = {"Idling", "TargetMove", "Search1", "Search2", "Wander"},
    motions = {idle = "010", run = "040", combo = "300"},
    voices = 104,
    ready = empties_its_list,
    more_health = true,
}

Fight.bosses.b63ex00 = {      -- Vanitas and Ventus in one
    attacks = {
        combo = "SuccessionAttack2", dark_thundaga = "DarkThundaga", light_pillars = "GrandCross",
        ultimate_charge = "UltimateCharge", shadow_dive = "ShadowDiving", falling_strike = "WarpAttack2",
    },
    answers = {cartwheel = "Cartwheel", jump_back = "BackhandsSpringJump", warp = "Warp2"},
    quiet = {"Idling", "TargetWalk", "TargetMove", "Wander"},
    motions = {idle = "010", combo = "300"},
    voices = 104,
    ready = empties_its_list,
    more_health = true,
}

Fight.bosses.b50ex00 = {      -- Terra-Xehanort
    attacks = {
        combo = "Combo", far_command = "DistanceAttackCommand3",
    },
    answers = {evade = "EvasionAction", warp = "WarpMove"},
    quiet = {"BattleIdling", "BattleSearchIdling", "Move", "Front_Move", "Approache"},
    idle = "BattleIdling",
    voices = 108,
    ready = function(self)
        self.stack:clear()
        self.stack:push("BattleIdling")
    end,
    more_health = true,
}

Fight.bosses.b30ex00 = {      -- Braig
    attacks = {
        round_shots = "RoundShoot", dash_shots = "DashShoot", charged_shot = "ChargeShoot",
        upside_down_shots = "InvertedShoot", warp_shots = "WarpShoot", ultima = "ArutemaShoot",
    },
    answers = {escape = "Escape"},
    quiet = {"Idling", "WaitIdling"},
    voices = 109,
    ready = empties_its_list,
    more_health = true,
    places = function(self, home)
        self.CenterVecter = home(0, 0, 0)
        self.CenterArutemaVecter = home(0, 4, 0)
        -- His script has put him already in the middle of his own room.
        Entity.SetLocalPos(self.myHandle, self.CenterVecter)
        Entity.SetOldLocalPos(self.myHandle, self.CenterVecter)
    end,
}

Fight.bosses.b02ex00 = {      -- The Dark Hide
    attacks = {
        claw = "ScratichFast1", right_claw = "Scratich_Right", left_claw = "Scratich_Left",
        tail = "TailAttack", rush = "RushAttack1", bite = "JumpBite", rolling = "ChainRoll",
        nova = "SparNova",
    },
    answers = {step_back = "BackStep", feint = "FeintJump"},
    quiet = {"Idling", "Idling1", "Idling2", "RightAndLeftMove", "FormerStep"},
    ready = empties_its_list,
    more_health = true,
    from_home = {
        WallNow = true, WallEnd = true, SetMapOutDist = true, Battole1Rush = true, ScratichFast1 = true,
        ScratichFast11 = true, Scratich1 = true, Scratich11 = true, TailAttack1 = true,
    },
    goes_for_everybody = true,
    mend = function(states)
        -- His second part starts with a scene of his room: its cameras, and where he and the
        -- player stand in it. Here he only changes, and roars.
        local scene = states.NextBattleSetup
        function scene.OnBeginState(self)
            Entity.ClearSpeed(self.myHandle)
            self:OutEyeLight()
            self:SetEyeLight2()
            self:setMotionNoCheck("012", 1, 1)
            self.mirageRoars = 120
        end
        function scene.OnUpdate(self)
            self.mirageRoars = self.mirageRoars - Entity.GetFrameRate(self.myHandle)
            if self.mirageRoars <= 0 then
                self:GotoState("Idling")
            end
        end
        function scene.OnEndState(self)
            self:changeTexAnim()
            self.AttackFlag = 0
        end
    end,
}

Fight.bosses.b01he00 = {      -- Hades
    attacks = {
        fire_claws = "FingernailofFire", mega_fire = "MegaFire", crossing_blades = "BladesCrossing",
        freeze = "Freeze",
    },
    quiet = {"Idling", "Move", "Search", "Watching"},
    voices = 116,
    more_health = true,
}

Fight.bosses.b40he00 = {      -- Zack
    attacks = {
        combo = "ComboAttack", light_wave = "Hakougeki", climb_hazard = "Climbhazard",
    },
    answers = {jump_back = "BackJump", short_jump_back = "BackJump_Short"},
    quiet = {"Idling", "Move", "Approache"},
    ready = function(self)
        self.stack:clear()
        self.stack:push("Move")
    end,
    more_health = true,
}
Fight.bosses.b30he00 = Fight.bosses.b40he00      -- Zack, in the dark

Fight.bosses.b01sb00 = {      -- Maleficent
    attacks = {
        staff = "StaffAttack", meteor = "Meteor", thunder = "Thunder", thundaga = "Thundaga",
        sleep_lights = "CharmFlash", soldiers = "SoldierSummons",
    },
    answers = {teleport = "Teleport"},
    quiet = {"IdlingA", "IdlingB", "IdlingC", "Idling", "Move", "Wander"},
    idle = "IdlingA",
    voices = 114,
    ready = function(self)
        self.stack:clear()
        self.stack:push("IdlingA")
    end,
    more_health = true,
    without = {fairy = true},      -- Ventus's own, with a command of that fight.
    from_home = {Move = true, ChangeWarpState = true},
    mend = function(states, class)
        -- Where she goes is a place of her room, or behind whom she wants to hit.
        for _, name in ipairs({"Move", "ChangeWarpState"}) do
            local action = class[name]
            class[name] = function(self, ...)
                self.mirageTeleports = true
                return action(self, ...)
            end
        end
        local teleport = states.Teleport.OnUpdate
        function states.Teleport.OnUpdate(self)
            if self.mirageTeleports and self.warpPosUpdate ~= true and self.mirageHome then
                self.warpPos:set(self.warpPos:getx() + self.mirageHome.x,
                    self.warpPos:gety() + self.mirageHome.y, self.warpPos:getz() + self.mirageHome.z)
            end
            self.mirageTeleports = nil
            return teleport(self)
        end
        -- Her soldiers are one of each in turn, and not by chance: the same for everyone.
        local summon = states.SoldierSummons.OnUpdate
        function states.SoldierSummons.OnUpdate(self)
            local create = Entity.CreateEntity
            function Entity.CreateEntity(name, place, ...)
                local turn = 1
                for which, soldier in pairs(self.soilder) do
                    turn = Entity.IsAlive(soldier) == false and which or turn
                end
                if self.mirageHome then
                    place:set(place:getx() + self.mirageHome.x, place:gety() + self.mirageHome.y,
                        place:getz() + self.mirageHome.z)
                end
                return create(turn % 2 == 0 and "m02sb00" or "m01sb00", place, ...)
            end
            local ran, problem = pcall(summon, self)
            Entity.CreateEntity = create
            if not ran then
                error(problem, 0)
            end
        end
    end,
}

Fight.bosses.b01pp00 = {      -- Captain Hook
    attacks = {
        stab = "RushStab", crossed_cuts = "RushXCutting", jump_cut = "JumpCutting",
        many_stabs = "DisturbStab", small_bombs = "PresentBombSmall", big_bomb = "PresentBombLarge",
    },
    answers = {guard = "Guard", evade = "Evade", step_back = "BackStep", anger = "Angry"},
    quiet = {"Idling", "TargetMove", "Step", "LosingBreath"},
    voices = 131,
    ready = empties_its_list,
    more_health = true,
    mend = function(states)
        -- Below the ground of his room there is the sea, and he jumps out of it to the deck. Other
        -- maps have their ground lower, and nothing of that.
        function states.Jump.OnBeginState() end
        function states.Jump.OnUpdate(self)
            self:GotoState("Idling")
        end
    end,
}

Fight.bosses.b20pp00 = {      -- Peter Pan
    attacks = {
        stab = "Attack1", flying_stab = "Attack2", spin = "Attack3", dive = "Attack4",
    },
    quiet = {"Idling", "Move", "BeforeAttackIdling"},
    voices = 130,
    ready = empties_its_list,
    more_health = true,
    from_home = {Move = true},
}

Fight.bosses.b10ls00 = {      -- Captain Gantu
    attacks = {
        blaster = "BlasterShot", many_shots = "RandomBlaster", chop = "Cuttingdown", tackle = "Tackle",
    },
    quiet = {"Idling", "Move"},
    voices = 141,
    more_health = true,
    goes_for_everybody = true,
}

Fight.bosses.b01ls00 = {      -- Metamorphosis
    attacks = {
        punch = "Punch", spin = "SpinAttack", dive = "SpiralDiving", slalom = "SpiralGiantSlalom",
        thunder_rain = "ThundagaShower", shots = "Trybaster",
    },
    answers = {take_off = "TakeOff", land = "Landing", flee = "Flee"},
    quiet = {"Idling", "AirIdling", "AirWander", "AirWander2", "GroundWander", "Think"},
    voices = 143,
    ready = empties_its_list,
    more_health = true,
    without = {WarpCore = true},   -- What the player has to defend in the story.
    from_home = {GroundWander = true, AirWander = true},
    mend = function(states)
        -- So it holds on to nothing.
        function states.StickFastToWarpCore.OnBeginState() end
        function states.StickFastToWarpCore.OnEndState() end
        function states.StickFastToWarpCore.OnUpdate(self)
            self:GotoState(self.stack:pop(1))
        end
    end,
}

Fight.bosses.b01sw00 = {      -- The Mad Treant
    attacks = {
        swing = "Attack1", spin = "SpinBonber", falling_fruit = "MeteorCannon", roots = "RoootSpier",
        dive = "Ground_diver", poison = "JumpingPoison",
    },
    answers = {counter = "Counter", anger = "Anger", jump_away = "EscapeJumping"},
    quiet = {"Idling", "Move", "RandomMove", "Approach", "Search"},
    ready = empties_its_list,
    more_health = true,
    from_home = {EscapeJumping = true, CreateSpier = true},
}

Fight.bosses.b01cd00 = {      -- The Symphony Master
    attacks = {
        big_baton = "BigBatonAttack", thrown_baton = "BatonThrow", jump = "JumpAttack",
        spin = "SpinAttack", instruments = "MusicalInstrumentAttack", orchestra = "OrchestraHit",
    },
    answers = {hysteria = "Hysteria"},
    quiet = {"Idling", "Move", "Wait"},
    ready = empties_its_list,
    more_health = true,
}

-- What the mod mends in his own script, for a copy of him with another name.
--@ERAQUS@

-- ---------------------------------------------------------------------------------------
-- Small things.
-- ---------------------------------------------------------------------------------------
local vectors = {}
local function vector(name, x, y, z)   -- One for each use: the game keeps none of them.
    local v = vectors[name]
    if not v then
        v = FVECTOR3.new(0, 0, 0)
        vectors[name] = v
    end
    v:set(x or 0, y or 0, z or 0)
    return v
end

local function is_host(self)
    return not Entity.HasNetGameHandle(self.myHandle) or Enemy.IsNetworkMaster(self.myHandle) ~= false
end

local function has_target(self)
    return self.targetHandle ~= nil and self.targetHandle ~= NULL_HANDLE
end

-- A line in the log of the mod (bbspspnet_log.txt), once each.
local function report(boss, text)
    if boss.told[text] then
        return
    end
    boss.told[text] = true
    pcall(Bullet.CreateEffectBullet, 0, "KH1FX", "log " .. boss.file .. ": " .. text)
end

-- The whole part of a number.
local function whole(number)
    return number - number % 1
end

local function set_of(list)
    local set = {}
    for _, name in pairs(list or {}) do
        set[name] = true
    end
    return set
end

-- What a function of ours is given in braces, and what it may be.
local function options(given, allowed, what)
    given = given or {}
    if type(given) ~= "table" then
        error(what .. " takes its options in braces: { ... }", 3)
    end
    for name in pairs(given) do
        if allowed[name] == nil then
            local names = {}
            for known in pairs(allowed) do
                names[#names + 1] = known
            end
            table.sort(names)
            error(what .. ' has no "' .. tostring(name) .. '"; it has ' .. table.concat(names, ", "), 3)
        end
    end
    return setmetatable({}, {__index = function(_, name)
        if given[name] ~= nil then
            return given[name]
        end
        return allowed[name]
    end})
end
local NOTHING = false   -- An option that is not there unless it is given.

-- ---------------------------------------------------------------------------------------
-- The places that some scripts of the story know by heart are of their own rooms, counted from
-- the middle. In a fight, the middle is where the boss was placed.
-- ---------------------------------------------------------------------------------------
local function is_vector(value)
    local ran, x = pcall(function() return value:getx() end)
    return ran and type(x) == "number"
end

local function shift(vector, home, way)
    vector:set(vector:getx() + home.x * way, vector:gety() + home.y * way, vector:getz() + home.z * way)
end

-- The game's functions that take or give a place, as if the map's middle were the boss's home.
local function from_there(home)
    local list = {}
    local function instead(space, name, how)
        if space[name] then
            list[#list + 1] = {space, name, how(space[name])}
        end
    end
    for _, name in ipairs({"GetWorldPos", "GetWorldPos2"}) do
        instead(Entity, name, function(own)
            return function(out, ...)
                own(out, ...)
                shift(out, home, -1)
            end
        end)
    end
    -- In which of what they are given the place is.
    local function takes(space, name, at)
        instead(space, name, function(own)
            return function(...)
                local given = {...}
                if not is_vector(given[at]) then
                    return own(...)
                end
                shift(given[at], home, 1)
                local result = own(...)
                shift(given[at], home, -1)
                return result
            end
        end)
    end
    for _, name in ipairs({"SetLocalPos", "SetOldLocalPos", "CalcDistance", "CalcDistanceSq", "CalcDistanceXZ",
        "CalcDistanceXZSq", "CalcDirection", "TurnTargetDegree", "TurnTargetYDegree"}) do
        takes(Entity, name, 2)
    end
    takes(Entity, "SetEffect", 4)
    takes(Bullet, "CreateBullet", 2)
    takes(Entity, "CreateEntity", 2)
    instead(Collision, "IntersectRayBg", function(own)
        return function(out, kind, from, to, ...)
            shift(from, home, 1)
            shift(to, home, 1)
            local result = own(out, kind, from, to, ...)
            shift(from, home, -1)
            shift(to, home, -1)
            if out ~= from and out ~= to then
                shift(out, home, -1)
            end
            return result
        end
    end)
    return list
end

-- Puts them there, or back.
local function swap(list)
    for _, one in ipairs(list) do
        local space, name = one[1], one[2]
        space[name], one[3] = one[3], space[name]
    end
end

local function guarded(after, ...)
    local results = {pcall(...)}
    after()
    if not results[1] then
        error(results[2], 0)
    end
    return unpack(results, 2)
end

-- Its home, and what it does in its room's own places, from there. And what it makes that is only
-- for its own fight, left out.
local function give_home(known, class)
    local function wrapped(action)
        return function(self, ...)
            local home = self.mirageHome
            if not home or self.mirageThere or (home.x == 0 and home.y == 0 and home.z == 0) then
                return action(self, ...)
            end
            local list = from_there(home)
            self.mirageThere = list   -- One inside another: once.
            swap(list)
            return guarded(function()
                swap(list)
                self.mirageThere = nil
            end, action, self, ...)
        end
    end
    -- The state that comes after is not seen from there, unless it is another of them.
    local goto_state = known.from_home and class.GotoState
    if goto_state then
        function class.GotoState(self, ...)
            local list = self.mirageThere
            if not list then
                return goto_state(self, ...)
            end
            swap(list)
            self.mirageThere = nil
            return guarded(function()
                self.mirageThere = list
                swap(list)
            end, goto_state, self, ...)
        end
    end
    for name in pairs(known.from_home or {}) do
        local state = class.states[name]
        if class[name] then
            class[name] = wrapped(class[name])
        elseif state then
            for _, part in ipairs({"OnBeginState", "OnUpdate"}) do
                state[part] = state[part] and wrapped(state[part])
            end
        end
    end
    -- In the story there is only one to go for, and some scripts do not look for more.
    for _, state in pairs(known.goes_for_everybody and class.states or {}) do
        local begin = state.OnBeginState
        function state.OnBeginState(self, ...)
            begin(self, ...)
            if is_host(self) and self.targetHandle == Player.GetHandle() then
                self.targetHandle = Enemy.SearchAttackEntity(self.myHandle, SEARCH_TYPE_NEAR)
            end
        end
    end
    local init = class.OnInit
    function class.OnInit(self, handle, ...)
        local place = FVECTOR3.new(0, 0, 0)
        Entity.GetWorldPos(place, handle)
        local home = {x = place:getx(), y = place:gety(), z = place:getz()}
        self.mirageHome = home
        local create = Bullet.CreateBullet
        function Bullet.CreateBullet(name, ...)
            if known.without and known.without[name] then
                return NULL_HANDLE
            end
            return create(name, ...)
        end
        guarded(function() Bullet.CreateBullet = create end, init, self, handle, ...)
        if known.places then
            known.places(self, function(x, y, z)
                return FVECTOR3.new(home.x + x, home.y + y, home.z + z)
            end)
        end
    end
end

-- ---------------------------------------------------------------------------------------
-- "me": the boss, inside one of its moves.
-- ---------------------------------------------------------------------------------------
local Me = {}
Me.__index = Me

-- What a move changes goes back to how it was when the move ends, however it ends.
local function until_the_end(me, what, restore)
    if not me.undo[what] then
        me.undo[what] = restore
    end
end
local function undo(me, what)
    local restore = me.undo[what]
    me.undo[what] = nil
    if restore then
        restore()
    end
end

-- ---- Time.

-- me:wait(1.5): the boss goes on as it is for that many seconds.
function Me:wait(seconds)
    local left = seconds * FRAMES
    repeat
        left = left - self.frames
        coroutine.yield()
    until left <= 0
end

-- me:repeat_for(2, function() me:face_player(3) end): does it all the time for so many
-- seconds. If the function returns true, it stops there.
function Me:repeat_for(seconds, action)
    local left = seconds * FRAMES
    while left > 0 do
        if action() then
            return true
        end
        left = left - self.frames
        coroutine.yield()
    end
    return false
end

-- ---- Animations. By their name ("walk", in boss.motions) or by the game's own ("030").

function Me:play(name, speed)
    name = self.boss.motions[name] or name
    local motion = self.motions[name]
    if motion == nil then
        motion = Entity.GetMotionIndex(self.handle, name)
        self.motions[name] = motion
    end
    if type(motion) ~= "number" or motion < 0 then
        error('there is no animation "' .. tostring(name) .. '"', 2)
    end
    Entity.SetMotion(self.handle, motion)
    if self.playing_speed ~= (speed or 1) then
        self.playing_speed = speed or 1
        Entity.SetMotionSpeed(self.handle, self.playing_speed)
        until_the_end(self, "speed", function()
            self.playing_speed = 1
            Entity.SetMotionSpeed(self.handle, 1)
        end)
    end
    self.has_played, self.posing = true, false
end

-- Some animations take it along: those of a combo go forward. After this they do not, until the
-- move or the scene ends, or me:stay_put(false). In a scene that is how it starts.
function Me:stay_put(yes)
    if yes == false then
        return undo(self, "place")
    end
    until_the_end(self, "place", function()
        Entity.SetRootMoveScale(self.handle, 1, 1, 1)
    end)
    Entity.SetRootMoveScale(self.handle, 0, 1, 0)   -- (Up and down it does: it jumps.)
end

function Me:wait_animation()
    repeat
        coroutine.yield()
    until Entity.IsMotionEnd(self.handle)
end

function Me:play_and_wait(name, speed)
    self:play(name, speed)
    self:wait_animation()
end

-- me:wait_frame(26): until the animation gets there, to strike or shoot at the right moment.
function Me:wait_frame(frame)
    repeat
        coroutine.yield()
    until Entity.GetMotionNowFrame(self.handle) >= frame or Entity.IsMotionEnd(self.handle)
end

-- ---- Where things are. Distances are in the game's metres: a character is under two tall.

function Me:distance()
    return has_target(self.body) and Entity.CalcDistanceXZ(self.handle, self.body.targetHandle) or 0
end

function Me:position()
    local at = vector("position")
    Entity.GetWorldPos(at, self.handle)
    return at:getx(), at:gety(), at:getz()
end

function Me:player_position()
    if not has_target(self.body) then
        return self:position()
    end
    local at = vector("player")
    Entity.GetWorldPos(at, self.body.targetHandle)
    return at:getx(), at:gety(), at:getz()
end

-- me:look_for("near") or me:look_for("far"): whom the move is for. Near is who hurts him most
-- and, while nobody does, the nearest.
function Me:look_for(which)
    self.body.targetHandle = Enemy.SearchAttackEntity(self.handle,
        which == "far" and SEARCH_TYPE_FAR or SEARCH_TYPE_NEAR)
end

-- me:face_player(): turns to the player at once; me:face_player(5), five degrees a frame.
function Me:face_player(degrees)
    if has_target(self.body) then
        Entity.TurnTargetYDegree(self.handle, self.body.targetHandle, degrees or 180)
    end
end

-- ---- Moving about. Speeds are in metres a second.

local function push(me, sideways, up, forward)
    local speed = vector("speed", sideways / FRAMES, up / FRAMES, forward / FRAMES)
    until_the_end(me, "movement", function()
        Entity.ClearSpeed(me.handle)
    end)
    if up ~= 0 then
        Entity.CalcVelocity(me.handle, speed)
    else
        Entity.CalcVelocityXZ(me.handle, speed)
    end
end

function Me:stop()
    self.undo.movement = nil
    Entity.ClearSpeed(self.handle)
end

-- me:walk_to_player{speed = 4, stop_at = 2, seconds = 3, animation = "walk"}
-- True if it got there, false if the time was over.
function Me:walk_to_player(given)
    local o = options(given, {speed = 4, stop_at = 2, seconds = 5, animation = "walk", turn = 6},
        "me:walk_to_player")
    if o.animation then
        self:play(o.animation)
    end
    local arrived = self:repeat_for(o.seconds, function()
        self:face_player(o.turn)
        if self:distance() <= o.stop_at then
            return true
        end
        push(self, 0, 0, o.speed)
    end)
    self:stop()
    return arrived
end

-- me:dash{speed = 20, seconds = 0.4}: straight on, or with sideways = 20 to its left.
function Me:dash(given)
    local o = options(given, {speed = 20, sideways = 0, seconds = 0.4, animation = NOTHING}, "me:dash")
    if o.animation then
        self:play(o.animation)
    end
    self:repeat_for(o.seconds, function()
        push(self, o.sideways, 0, o.speed)
        return Entity.IsWall(self.handle)
    end)
    self:stop()
end

-- The floor under a point, and how far one can go to it without crossing a wall.
local function on_the_floor(from_x, from_z, x, y, z)
    local from = vector("from", from_x, y + 0.5, from_z)
    local to = vector("to", x, y + 0.5, z)
    local free = vector("free")
    Collision.IntersectRayBg(free, COLL_KIND_ENEMY, from, to)
    local over = vector("from", free:getx(), free:gety(), free:getz())
    local under = vector("to", free:getx(), free:gety() - 25, free:getz())
    local floor = vector("floor")
    Collision.IntersectRayBg(floor, COLL_KIND_ENEMY, over, under)
    return floor
end

local function put(me, x, y, z)
    local center_x, center_y, center_z = me:player_position()
    local floor = on_the_floor(center_x, center_z, x, y or center_y, z)
    Entity.SetLocalPos(me.handle, floor)
    Entity.SetOldLocalPos(me.handle, floor)
    me:face_player()
end

-- me:appear_at(0, 0): in that point of the map. me:appear_beside_player{distance = 3,
-- angle = 90}: 0 is in front of the player, 180 behind.
function Me:appear_at(x, z)
    local _, y = self:position()
    put(self, x, y, z)
    self:appear()
end

function Me:appear_beside_player(given)
    local o = options(given, {distance = 2, angle = 0, seconds = 0.15}, "me:appear_beside_player")
    if has_target(self.body) then
        local x, y, z = self:player_position()
        local facing = vector("facing")
        Entity.GetRot(facing, self.body.targetHandle)
        local turn = facing:gety() + o.angle * PI / 180
        put(self, x + Math.Sin(turn) * o.distance, y, z + Math.Cos(turn) * o.distance)
    end
    self:appear(o.seconds)
end

function Me:appear_behind_player(distance)
    self:appear_beside_player{distance = distance or 1.5, angle = 180}
end

-- ---- Out of sight and out of reach.

local function solid(me, yes)
    local on = yes and 1 or 0
    Entity.EnableDamageColl(me.handle, on)
    Entity.EnableBodyColl(me.handle, on)
    Entity.EnableLockonAndShooton(me.handle, on)
end

local function fade(me, from, to, seconds)
    Entity.SetupModelFade(me.handle, from, to, seconds * FRAMES)
    for _, part in ipairs(me.boss.known.parts) do
        local handle = me.body[part]
        if handle ~= nil and handle ~= NULL_HANDLE then
            Entity.SetupModelFade(handle, from, to, seconds * FRAMES)
        end
    end
end

-- me:vanish(0.3): fades away in that time. Nobody can hit it until it appears.
function Me:vanish(seconds)
    if self.undo.vanished then
        return
    end
    solid(self, false)
    fade(self, 1, 0, seconds or 0.15)
    until_the_end(self, "vanished", function()
        solid(self, true)
        fade(self, 0, 1, self.fading or 0.15)
    end)
end

function Me:appear(seconds)
    self.fading = seconds
    undo(self, "vanished")
    self.fading = nil
end

-- me:untouchable(true): hits do nothing to it. me:unstoppable(true): they hurt it but do not
-- stop what it is doing. With false, as before.
function Me:untouchable(yes)
    if yes == false then
        undo(self, "untouchable")
        return
    end
    Enemy.EnableInvincible(self.handle, 1)
    until_the_end(self, "untouchable", function()
        Enemy.EnableInvincible(self.handle, 0)
    end)
end

function Me:unstoppable(yes)
    if yes == false then
        undo(self, "unstoppable")
        return
    end
    Enemy.EnableNoDamageReaction(self.handle, 1)
    until_the_end(self, "unstoppable", function()
        Enemy.EnableNoDamageReaction(self.handle, 0)
    end)
end

-- me:floating(true): it does not fall.
function Me:floating(yes)
    if yes == false then
        undo(self, "floating")
        return
    end
    Entity.EnableGravity(self.handle, 0)
    until_the_end(self, "floating", function()
        Entity.EnableGravity(self.handle, 1)
    end)
end

-- ---- Effects of your own, which the game has not got. The fight's text says which:
--
--     effects: dark_flame, burst
--
-- and each is a text beside it, dark_flame.effect, with PNG pictures of yours (effects.py, in
-- FightKit, tells all that it can say).

local OWN = {on = NOTHING, at_player = false, at = NOTHING, forward = 0, left = 0, height = 0,
    angle = 0, size = 1, seconds = NOTHING, stays = false, number = 0}
local FIRST_TAG = 100000   -- (The scripts of the online mod number theirs from one.)
local next_tag = FIRST_TAG
local Own = {}
Own.__index = Own

local function ask(own, words)
    pcall(Bullet.CreateEffectBullet, own.rides or 0, "KH1FX", own.file .. " " .. words)
end
local function new_own(boss, name, number)
    local file = boss.effects[name]
    if not file then
        local names = {}
        for known in pairs(boss.effects) do
            names[#names + 1] = known
        end
        table.sort(names)
        error('the fight has no effect "' .. tostring(name) .. '"; its "effects:" line says '
            .. (names[1] and table.concat(names, ", ") or "none"), 3)
    end
    next_tag = next_tag + 1
    return setmetatable({file = file, number = number or 0, tag = next_tag}, Own)
end
local function put(own, x, y, z, turn)
    ask(own, own.number .. " " .. x .. " " .. y .. " " .. z .. " " .. turn .. " " .. own.tag)
end

-- local flame = me:own_effect("dark_flame"): where the boss is, and with its front to his. It
-- stops when the move ends, unless stays = true: then, when he does. What it has already let
-- out goes in its own time.
--   on = "center"          it goes with him, on that bone: "Root" is his feet; "center", his
--                          middle; the hands and the rest have names of their own in each boss
--   at_player = true       where the player is
--   at = {5, 0, -3}        a place of the map
--   forward, left, height  metres from there; angle, degrees to a side. (On a bone, only height.)
--   size = 2               twice as large
--   seconds = 3            for that long
--   number = 12            which one, of a file of kh1fx with many
function Me:own_effect(name, given)
    local o = options(given, OWN, "me:own_effect")
    local own = new_own(self.boss, name, o.number)
    if o.on then
        local bone = Entity.GetBoneIndex(self.handle, o.on)
        if type(bone) ~= "number" or bone < 0 then
            error('he has no bone "' .. tostring(o.on) .. '"', 2)
        end
        own.rides = self.handle
        ask(own, "on " .. own.number .. " " .. own.tag .. " " .. o.height .. " " .. bone)
    else
        local x, y, z
        if o.at then
            x, y, z = o.at[1], o.at[2], o.at[3]
        elseif o.at_player and has_target(self.body) then
            x, y, z = self:player_position()
        else
            x, y, z = self:position()
        end
        local facing = vector("facing")
        Entity.GetRot(facing, self.handle)
        local turn = facing:gety() + o.angle * PI / 180
        local sine, cosine = Math.Sin(turn), Math.Cos(turn)
        put(own, x + sine * o.forward + cosine * o.left, y + o.height,
            z + cosine * o.forward - sine * o.left, turn)
    end
    if o.size ~= 1 then
        own:resize(o.size)
    end
    own.stays, own.frames = o.stays, o.seconds and o.seconds * FRAMES or nil
    self.owned[#self.owned + 1] = own
    return own
end

function Own:move(x, y, z)        -- flame:move(5, 0, -3), to a place of the map.
    ask(self, "move " .. self.tag .. " " .. x .. " " .. y .. " " .. z)
end
function Own:resize(size)         -- flame:resize(2), twice as large as it is made.
    ask(self, "scale " .. self.tag .. " " .. size)
end
function Own:spin(degrees)        -- flame:spin(90), degrees a second round itself.
    ask(self, "spin " .. self.tag .. " " .. degrees * PI / 180 / FRAMES)
end
function Own:fade(seconds)        -- flame:fade(1), all of it goes out in that time.
    ask(self, "fade " .. self.tag .. " " .. (seconds or 1) * FRAMES)
    self.over = true
end
function Own:stop()               -- flame:stop(), no more of it comes.
    if not self.over then
        ask(self, "end " .. self.tag)
        self.over = true
    end
end

-- Each frame, those that are for a time; and when a move ends, or he does, those that were his.
local function tend(me, ends)
    local owned = me.owned
    for at = #owned, 1, -1 do
        local own = owned[at]
        if own.frames then
            own.frames = own.frames - me.frames
        end
        if ends == "all" or (ends == "move" and not own.stays) or (own.frames and own.frames <= 0) then
            own:stop()
        end
        if own.over then
            table.remove(owned, at)
        end
    end
end

-- ---- Attacks. How much each hurts and what it does to the player is a number of the boss's
-- own list (its .epd file): attack = 3. Animations that strike have theirs already.

local SHOT = {effect = NOTHING, look = NOTHING, file = NOTHING, hit = NOTHING, hit_look = NOTHING, attack = 1, speed = 12, homing = 0,
    size = 0.5, height = 1, angle = 0, tilt = 0, forward = 0, seconds = 4, reach = 60, delay = 0,
    walls = true, reflect = true}
local shot_being_made

-- me:shoot("light_ball") or me:shoot{effect = "B015_OBO_00_0", attack = 3, speed = 10,
-- homing = 2, angle = 30}: angle, to one side; homing, the degrees it turns to the player
-- in a frame; delay, the seconds it waits before it goes. With effects of your own: look =
-- "dark_flame", and hit_look = "burst" where it strikes.
function Me:shoot(kind, given)
    if type(kind) == "table" then
        kind, given = nil, kind
    end
    local known = kind and self.boss.shots[kind]
    if kind and not known then
        error('there is no shot "' .. tostring(kind) .. '" in boss.shots', 2)
    end
    local all = {}
    for name, value in pairs(known or {}) do
        all[name] = value
    end
    for name, value in pairs(given or {}) do
        all[name] = value
    end
    local o = options(all, SHOT, "me:shoot")
    if not o.effect and not o.look then
        error("me:shoot needs an effect, a look, or the name of one of boss.shots", 2)
    end
    local x, y, z = self:position()
    local facing = vector("facing")
    Entity.GetRot(facing, self.handle)
    local turn = facing:gety() + o.angle * PI / 180
    local at = vector("shot", x + Math.Sin(turn) * o.forward, y + o.height, z + Math.Cos(turn) * o.forward)
    local toward = vector("toward", -o.tilt * PI / 180, turn, 0)
    shot_being_made = {options = o, owner = self.handle, target = self.body.targetHandle,
        file = o.file or self.boss.name, hit = o.hit or not o.hit_look and o.effect,
        look = o.look and new_own(self.boss, o.look), hit_look = o.hit_look and new_own(self.boss, o.hit_look),
        at = {at:getx(), at:gety(), at:getz(), turn}, owned = self.owned}
    local bullet = Bullet.CreateBullet("mirshot", at, toward)
    shot_being_made = nil
    SetBulletAttackParam(bullet, self.handle, o.attack)
    if not o.reflect then
        Bullet.EnableReflect(bullet, 0)
    end
    return bullet
end

local BLAST = {effect = NOTHING, look = NOTHING, file = NOTHING, hit = NOTHING, hit_look = NOTHING, attack = 1,
    size = 3, seconds = 0.5, height = 0, delay = 0, at_player = false}

-- me:blast{effect = "...", attack = 2, size = 3}: around the boss; with at_player = true,
-- where the player is.
function Me:blast(given)
    local all = options(given, BLAST, "me:blast")
    local o = {speed = 0, walls = false, reflect = false}
    for name in pairs(BLAST) do
        o[name] = all[name]
    end
    o.at_player = nil
    if all.at_player and has_target(self.body) then
        local x, _, z = self:player_position()
        local my_x, _, my_z = self:position()
        local facing = vector("facing")
        Entity.GetRot(facing, self.handle)
        o.forward = Math.Sqrt((x - my_x) * (x - my_x) + (z - my_z) * (z - my_z))
        o.angle = (Math.Atan2(x - my_x, z - my_z) - facing:gety()) * 180 / PI
    end
    return self:shoot(o)
end

local Shot = {}
Shot.__index = Shot
function Shot:OnInit(handle)
    local made = shot_being_made
    self.myHandle, self.options, self.target = handle, made.options, made.target
    self.age, self.homing = 0, made.options.homing
    Bullet.SetCollision(handle, COLL_KIND_ENEMY, COLL_SHAPE_SPHERE, made.options.size, 0, handle)
    if made.options.effect then
        Bullet.CreateEffectBullet(handle, made.file, made.options.effect)
    end
    local file = made.hit and made.file or ""
    Bullet.SetHitAttackEffectName(handle, file, made.hit or "")
    Bullet.SetHitBgEffectName(handle, file, made.hit or "")   -- If nobody says, the game closes.
    self.look, self.hit_look, self.at, self.owned = made.look, made.hit_look, made.at, made.owned
    if self.look then
        put(self.look, self.at[1], self.at[2], self.at[3], self.at[4])
    end
    Bullet.SetMaxMoveDist(handle, made.options.reach)
    Entity.EnableGravity(handle, 0)
    if not made.options.walls then
        Entity.EnableBgColl(handle, 0)
        Bullet.EnableNoCheckHitBg(handle, 1)
    end
end
function Shot:OnUpdate()
    local o = self.options
    if self.look or self.hit_look then
        local now = vector("look")
        Entity.GetWorldPos(now, self.myHandle)
        self.at[1], self.at[2], self.at[3] = now:getx(), now:gety(), now:getz()
        if self.look then
            self.look:move(self.at[1], self.at[2], self.at[3])
        end
    end
    self.age = self.age + Entity.GetFrameRate(self.myHandle)
    if self.age >= (o.delay + o.seconds) * FRAMES then
        Bullet.DeleteBullet(self.myHandle)
        return
    end
    if self.age < o.delay * FRAMES or o.speed == 0 then
        return
    end
    if self.homing > 0 and self.target ~= nil and self.target ~= NULL_HANDLE then
        local at = vector("aim")
        Entity.GetWorldPos(at, self.target, 2)
        Entity.TurnTargetDegree(self.myHandle, at, self.homing)
    end
    Entity.CalcVelocity(self.myHandle, vector("flight", 0, 0, o.speed / FRAMES))
end
-- Where it strikes comes the other effect, once: half a second of it if it has no end of its
-- own. With zero the game goes on as it does.
local STRIKE = 0.5
function Shot:OnHitAttack()
    local own = self.hit_look
    if own then
        put(own, self.at[1], self.at[2], self.at[3], self.at[4])
        own.stays, own.frames = true, STRIKE * FRAMES
        self.owned[#self.owned + 1] = own
        self.hit_look = nil
    end
    return 0
end
Shot.OnHitBg = Shot.OnHitAttack
function Shot:OnDestroy()
    if self.look then
        self.look:stop()
    end
end
function Shot:OnReflect()
    self.homing, self.age = 0, 0   -- Struck back, it goes where it is sent.
    return 0
end
EntityFactory:Add("mirshot", function()
    return setmetatable({}, Shot)
end)

-- ---- To be seen and heard.

-- me:effect("B015_ISS_00_0"): where the boss is. on = "center" keeps it on that bone; file,
-- the one it is in, when it is not the boss's own.
function Me:effect(name, given)
    local o = options(given, {file = self.boss.name, on = NOTHING, height = 0}, "me:effect")
    local zero = vector("zero")
    if o.on then
        return Entity.AttachEffect(self.handle, o.file, name, o.on, zero, zero)
    end
    local x, y, z = self:position()
    return Entity.SetEffect(self.handle, o.file, name, vector("effect", x, y + o.height, z), zero)
end

function Me:sound(number)
    local x, y, z = self:position()
    Enemy.PlaySe(self.handle, number, vector("sound", x, y, z))
end

function Me:voice(number, bank)
    local x, y, z = self:position()
    Sound.PlayVoice(bank or self.boss.voices or 0, number, 1, vector("sound", x, y, z), SE_OPT_ALWAYS)
end

function Me:shake_camera()
    Camera.QuakeV(50, 0.5, 12)
end

-- ---- Health and luck.

function Me:health()   -- In hundredths of the whole.
    return Enemy.GetHp(self.handle) / Enemy.GetHpMax(self.handle) * EVERYTHING
end

function Me:heal(hundredths)
    if is_host(self.body) then
        Enemy.AddHp(self.handle, Enemy.GetHpMax(self.handle) * hundredths / EVERYTHING)
    end
end

-- The same numbers for everybody in the room: they come from the count of the boss's moves.
-- The game's Lua keeps numbers with some seven digits: these stay well under that.
local function luck(me)
    me.dice = (me.dice * 75 + 74) % 65537
    return me.dice / 65537
end

function Me:chance(hundredths)   -- me:chance(30): true three times out of ten.
    return luck(self) * EVERYTHING < hundredths
end

function Me:between(low, high)   -- Any number between those two.
    return low + (high - low) * luck(self)
end

function Me:pick(...)            -- One of them.
    return (select(1 + whole(luck(self) * select("#", ...)), ...))
end

-- ---- Afterwards.

-- me:then_do("combo"): the move that comes right after this one.
function Me:then_do(name)
    self.next_move = name
end

-- ---------------------------------------------------------------------------------------
-- A move of the script's is a state of the boss's, with one function that goes on for as
-- long as it needs: each frame it runs until it has to wait.
-- ---------------------------------------------------------------------------------------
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
    me.thread = nil
end

local start, state_of   -- Below.

local function move_state(boss, name, action)
    return {
        OnBeginState = function(body)
            -- (The game answers a guest with the host's.)
            body.targetHandle = Enemy.SearchAttackEntity(body.myHandle, SEARCH_TYPE_NEAR)
            local me = actor(boss, body)
            me.thread, me.next_move, me.has_played = coroutine.create(action), nil, false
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

-- ---------------------------------------------------------------------------------------
-- Which move, and when.
-- ---------------------------------------------------------------------------------------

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

-- ---------------------------------------------------------------------------------------
-- The scene that presents it. Until the battle starts the boss only waits; meanwhile it does
-- what the "plays" lines of the scene's text say, and boss.entrance. Everybody in the room
-- sees the scene in their own game, so everybody runs this.
-- ---------------------------------------------------------------------------------------
local SCENE_FRAMES = 30   -- A second, in the text of a scene.

local function act_in_scene(boss, body)
    if body.mirageScene == "over" then
        return
    end
    local me = actor(boss, body)
    if Enemy.IsAllEnemyWaiting() == false then
        clean(me)
        body.mirageScene = "over"
        return
    end
    if body.mirageScene ~= "on" then
        -- (In a round without a scene the game says from the start that there is one.)
        if Exusia.IsExistenceSchedule() ~= true then
            body.mirageScene = "comes"
            return
        elseif body.mirageScene ~= "comes" then
            return
        end
        body.mirageScene = "on"
        body.targetHandle = Enemy.SearchAttackEntity(body.myHandle, SEARCH_TYPE_NEAR)
        me.target = body.targetHandle
        me.scene_time, me.next_line, me.dice = 0, 1, 13
        me.thread = boss.entering and coroutine.create(boss.entering) or nil
        me:stay_put()
    end
    me.frames = Entity.GetFrameRate(body.myHandle)
    local line = boss.plays[me.next_line]
    if line and me.scene_time * SCENE_FRAMES >= line[1] * FRAMES then
        me.next_line = me.next_line + 1
        me:stay_put(not line[3])
        local ran, problem = pcall(me.play, me, line[2])
        if not ran then
            report(boss, "the scene, frame " .. line[1] .. ": " .. tostring(problem))
        end
        me.posing = ran
    elseif me.posing and Entity.IsMotionEnd(body.myHandle) then
        me.posing = false
        me:stay_put()
        pcall(me.play, me, "idle")   -- If it has one.
    end
    if me.thread then
        local ran, problem = coroutine.resume(me.thread, me)
        if not ran then
            report(boss, "boss.entrance: " .. tostring(problem))
        end
        if coroutine.status(me.thread) == "dead" then
            clean(me)
            me:stay_put()
        end
    end
    me.scene_time = me.scene_time + me.frames
end

-- The effects of his that go on after a move go when he does.
local function mind_effects(boss, class)
    local update, dead, destroyed = class.OnUpdate, class.OnDead, class.OnDestroy
    function class.OnUpdate(body, ...)
        local me = rawget(body, "mirageMe")
        if me and me.owned[1] then
            me.frames = Entity.GetFrameRate(body.myHandle)
            tend(me)
        end
        return update(body, ...)
    end
    local function ended(action)
        return function(body, ...)
            local me = rawget(body, "mirageMe")
            if me then
                tend(me, "all")
            end
            if action then
                return action(body, ...)
            end
        end
    end
    class.OnDead, class.OnDestroy = dead and ended(dead), ended(destroyed)
end

local function take_part(boss, class)
    local update = class.OnUpdate
    if update and (boss.entering or boss.plays[1]) then
        function class.OnUpdate(body, ...)
            act_in_scene(boss, body)
            return update(body, ...)
        end
    end
end

-- ---------------------------------------------------------------------------------------
-- A boss with nothing of the game's: its files, and a script that only says its moves.
-- ---------------------------------------------------------------------------------------
local function new_class(boss)
    local class = setmetatable({}, {__index = __StateMachine})
    class.__index = class
    local function idle_motion(body, name)
        local me = actor(boss, body)
        if me.standing ~= name and boss.motions[name] then
            me:play(name)
            me.standing = name
        end
    end
    class.states = {
        Appear = {
            OnBeginState = function(body)
                idle_motion(body, "idle")
                Entity.EnableLockonAndShooton(body.myHandle, 0)
            end,
            OnUpdate = function(body)
                if Enemy.IsAllEnemyWaiting() == false then
                    body:GotoState("Idling")
                end
            end,
            OnEndState = function(body)
                Entity.EnableLockonAndShooton(body.myHandle, 1)
            end,
        },
        -- Between moves it turns to the player and, if far, walks up to them.
        Idling = {
            OnBeginState = function(body)
                actor(boss, body).standing = nil
                idle_motion(body, "idle")
            end,
            OnUpdate = function(body)
                body.targetHandle = Enemy.SearchAttackEntity(body.myHandle, SEARCH_TYPE_NEAR)
                local me = actor(boss, body)
                me:face_player(4)
                if boss.walk_speed > 0 and me:distance() > boss.keeps_at then
                    idle_motion(body, "walk")
                    push(me, 0, 0, boss.walk_speed)
                else
                    idle_motion(body, "idle")
                    me:stop()
                end
            end,
            OnEndState = function(body)
                actor(boss, body):stop()
            end,
        },
        Dead = {},
    }
    function class.OnInit(body, handle)
        body.myHandle, body.targetHandle = handle, NULL_HANDLE
        Entity.EnableGravity(handle, 1)
        body:GotoState("Appear")
    end
    function class.OnUpdate(body)
        body:Update()
    end
    function class.OnReturnDamage(body)
        body:GotoState("Idling")
    end
    function class.OnDamageBefore()
        return 0
    end
    function class.OnReflect()
        return 0
    end
    function class.OnDead(body)
        SetupBossDead(body.myHandle)
        body:GotoState("Dead")
        return 1
    end
    return class
end

-- ---------------------------------------------------------------------------------------
-- The script's part put into the boss's own class.
-- ---------------------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------------------
-- "boss": what the script talks to.
-- ---------------------------------------------------------------------------------------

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
        more_health = known.more_health}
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

local function prepare(boss, class)
    if rawget(class, "mirageFight") then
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
    take_over(boss, class)
    take_part(boss, class)
end

-- ---------------------------------------------------------------------------------------
-- The client calls these two around the boss's own script.
-- ---------------------------------------------------------------------------------------
local register = EntityFactory.Add
local current

function Fight.open(name, file)
    local boss = new_boss(name, file)
    current = boss
    function EntityFactory.Add(factory, entity, create)
        if entity ~= name then
            return register(factory, entity, create)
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
    local boss = current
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
