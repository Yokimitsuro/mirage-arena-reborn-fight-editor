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

-- Calls something, and then after(), also when it fails.
local function guarded(after, ...)
    local results = {pcall(...)}
    after()
    if not results[1] then
        error(results[2], 0)
    end
    return unpack(results, 2)
end

-- Other functions of the game's instead of its own, each as {space, name, function}; or back.
local function swap(list)
    for _, one in ipairs(list) do
        local space, name = one[1], one[2]
        space[name], one[3] = one[3], space[name]
    end
end

-- Whether somebody else plays. The game answers with three, and no one where there are fewer. A
-- guest is never alone, although the character of the host may not be there yet.
local function with_others(self)
    local _, second, third = Player.GetPlayers()
    return network_guest(self) or (second ~= nil and second ~= 0 and second ~= NULL_HANDLE) or
        (third ~= nil and third ~= 0 and third ~= NULL_HANDLE)
end

-- The cameras that a state of a story boss has are for the one it goes for: the others keep
-- theirs. A state has them only to look at, and goes on when they end.
local function only_its_target_sees(state)
    for _, part in ipairs({"OnBeginState", "OnUpdate"}) do
        local action = state[part]
        state[part] = function(self, ...)
            if self.targetHandle == Player.GetHandle() then
                return action(self, ...)
            end
            local create = Camera.CreateExusiaCamera
            function Camera.CreateExusiaCamera()
                return NULL_HANDLE
            end
            return guarded(function() Camera.CreateExusiaCamera = create end, action, self, ...)
        end
    end
end

-- A scene in the middle of the battle: the screen goes dark, the players are hidden and held, and
-- the cameras look at a place of the boss's own room. Who is told late of its start, or early of
-- its end, would be left like that. Here all of it is left out, and the boss does the rest where he
-- is, as if the scene had been seen.
local function goes_on_in_battle(state)
    local function nothing() end
    local function done() return true end
    local function none() return NULL_HANDLE end
    for _, part in ipairs({"OnBeginState", "OnUpdate", "OnEndState"}) do
        local action = state[part]
        state[part] = function(self, ...)
            local list = {
                {Camera, "CreateExusiaCamera", none}, {Player, "ResetCamera", nothing},
                {Player, "NotifyEventStart", nothing}, {Player, "NotifyEventEnd", nothing},
                {Script, "StartFadeOut", nothing}, {Script, "IsEndFadeOut", done},
                {Script, "StartFadeIn", nothing}, {Script, "IsEndFadeIn", done},
                {Script, "DisablePauseChecker", nothing}, {Script, "EnablePauseChecker", nothing},
                {Script, "SetSceneColor", nothing}, {Entity, "SetLocalPos", nothing},
                {Entity, "SetOldLocalPos", nothing}, {Entity, "SetRot", nothing},
            }
            swap(list)
            return guarded(function() swap(list) end, action, self, ...)
        end
    end
end

-- Vanitas swims under the floor as a shadow, and comes up when he is right under the one he goes
-- for. A guest's is where the host's was a moment ago, and may never get that close: it stayed down
-- there for seconds while the host's was already striking. For it, somewhat further is close enough.
local function comes_up_with_the_hosts(state)
    local CLOSE, NEAR_ENOUGH = 0.5, 1.5 * 1.5
    local goes_on = state.OnUpdate
    function state.OnUpdate(self)
        local apart = Entity.CalcDistanceXZSq
        if network_guest(self) then
            function Entity.CalcDistanceXZSq(...)
                local far = apart(...)
                return far > NEAR_ENOUGH and far or CLOSE
            end
        end
        return guarded(function() Entity.CalcDistanceXZSq = apart end, goes_on, self)
    end
end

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
    mend = function(states)
        only_its_target_sees(states.UltimateFreeze)
    end,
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
    mend = function(states)
        comes_up_with_the_hosts(states.ShadowDiving)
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
    mend = function(states)
        only_its_target_sees(states.Restraint_Death)
        -- He is gone from sight at the very end of this one, which a guest may not get to.
        local ends = states.Banishu.OnEndState
        function states.Banishu.OnEndState(self)
            ends(self)
            if network_guest(self) and not self.BanishuFlag then
                self:EnablePredator(true)
            end
        end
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

Fight.bosses.b11ex00 = {      -- Vanitas at the end of Ventus's story
    attacks = {
        combo = "SuccessionAttack", cross_discharge = "XDisCharge", dark_thundaga = "DarkThundaga",
        dark_splicer = "DarkSplicer1GroundBattle", dark_axis = "DarkAxisGroundBattle",
    },
    answers = {cartwheel = "Cartwheel", jump_back = "BackhandsSpringJump"},
    quiet = {"Idling"},
    motions = {idle = "010", run = "040", combo = "300"},
    voices = 105,
    ready = empties_its_list,
    more_health = true,
    mend = function(_, class)
        -- In the story his room breaks when he has no health left, and the two go on in the air, in
        -- a battle of duels that is for Ventus alone. Here he falls as the others do.
        local falls = class.OnDead
        function class.OnDead(self, ...)
            self.airBattle = true
            return guarded(function() self.airBattle = false end, falls, self, ...)
        end
        -- The floor of that room comes with him, and the one of the map is there already.
        local init = class.OnInit
        function class.OnInit(self, ...)
            local create = Entity.CreateEntity
            function Entity.CreateEntity()
                return NULL_HANDLE
            end
            return guarded(function() Entity.CreateEntity = create end, init, self, ...)
        end
        -- What the game tells him of those duels.
        function class.OnMessage() end
    end,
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
    mend = function(states)
        comes_up_with_the_hosts(states.ShadowDiving)
    end,
}

-- Two of Terra-Xehanort's attacks leave something in the room that only their last moments take
-- away. A guest goes on with what the host does, which is often a moment before the end of his own.
local function leaves_nothing_behind(class)
    local HOVERS, FLIES, BETWEEN = 3, 2, 20    -- (Steps of a rock, and frames from one to the next.)
    local ends, every_frame = class.AttackEndState, class.OnUpdate
    function class.AttackEndState(self, ...)
        -- His cannon is a body of its own. This tells that it has not been taken away yet.
        if self.keyModelOffFlag == 1 then
            Entity.Out(self.workHandle)
        end
        -- The rocks that come out of the ground hang in the air until he throws them, one by one.
        self.mirageRocks = self.mirageRocks or {}
        for _, rock in pairs(self.RockstormBullet or {}) do
            if rock.handle then
                table.insert(self.mirageRocks, rock.handle)
                rock.handle = nil
            end
        end
        return ends(self, ...)
    end
    function class.OnUpdate(self, ...)
        local rocks = self.mirageRocks
        self.mirageNextRock = (self.mirageNextRock or 0) - Entity.GetFrameRate(self.myHandle)
        for index = #(rocks or {}), 1, -1 do
            local rock = EntityManager:GetEntity(rocks[index])
            if not rock or rock.noHitBg ~= 0 or rock.step == FLIES then
                table.remove(rocks, index)
            elseif self:GetState() == "Dead" then
                Bullet.DeleteBullet(rocks[index])
                table.remove(rocks, index)
            elseif rock.step == HOVERS and self.mirageNextRock <= 0 then
                rock.step, self.mirageNextRock = FLIES, BETWEEN
            end
        end
        return every_frame(self, ...)
    end
end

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
    mend = function(_, class)
        leaves_nothing_behind(class)
    end,
}

Fight.bosses.b51ex00 = Fight.bosses.b50ex00      -- Terra-Xehanort II, the one of Radiant Garden

-- The Guardian is a body of its own that goes for the player of the game it is in: it looks for
-- them, catches them and has a camera for them. So each game has its own, and everybody is attacked.
-- Terra-Xehanort tells it what to do, and a guest's does what the host's does: he may go on to
-- something else while the Guardian still has somebody here.
local function guardian_for_each(class)
    if rawget(class, "mirageEach") then
        return
    end
    rawset(class, "mirageEach", true)
    local states = class.states
    local LONGEST = 2.5 * FRAMES   -- That it holds somebody.
    -- Whoever it has is let go, with everything as it was before.
    local function let_go(self)
        local player = self.playerHandle
        if self.bCapture or self.mirageHolds then
            Entity.AttachCoord(NULL_HANDLE, "Root", player, "Root")
            Player.SetTrgFlagCancel(player, 1)
        end
        if self.bCapture then
            Entity.SetLocalPos(player, self.vPlayerPos)
            Entity.EnableLockon(self.terraHandle, 1)
            Camera.SetPlayerCameraSuspend(0)
        end
        if self.camHandle ~= NULL_HANDLE then
            Camera.CameraDestroy(self.camHandle)
            self.camHandle = NULL_HANDLE
        end
        if self.effHandle ~= NULL_HANDLE then
            Effect.Fadeout(self.effHandle, 0)
            self.effHandle = NULL_HANDLE
        end
        self.bCapture, self.mirageHolds = false, nil
    end
    -- From wherever it was, behind him again. He strikes alone, and by then it is out of sight.
    local function comes_back(self)
        Entity.ClearSpeed(self.myHandle)
        self:Attach(true)
        Entity.EnableBodyColl(self.myHandle, 1)
        Entity.EnableHeavy(self.myHandle, 0)
        self:AlphaFade(self.insTerra.bStatusAir == false and 0 or 1, 16)
    end

    -- It comes out once, in the scene that presents him, and after that it only stays there.
    local waits = states.Standby
    local waiting = waits.OnUpdate
    function waits.OnUpdate(self, ...)
        if Entity.GetCurrentMotion(self.myHandle) ~= self.MOT_IDLING and Entity.IsMotionEnd(self.myHandle) then
            Entity.SetMotion(self.myHandle, self.MOT_IDLING, -1)
        end
        waiting(self, ...)
    end

    -- It comes up from under the floor where each one is, and takes them up if it catches them.
    local dive = states.Attack2
    local dives, dived = dive.OnUpdate, dive.OnEndState
    local DOWN = 20   -- The last steps, once it has let go: it is back behind him.
    function dive.OnUpdate(self, ...)
        dives(self, ...)
        if self.nStep == 11 then   -- They are on the floor already.
            self.bCapture = false
        end
    end
    function dive.OnEndState(self, ...)
        local cut = self.nStep > 0 and self.nStep < DOWN
        let_go(self)
        if cut then
            comes_back(self)
        end
        FVECTOR3.set(self.vWork0, 1, 1, 1)
        Enemy.SetSceneColor(self.vWork0, 30)
        dived(self, ...)
    end

    -- It goes off to grab somebody, and comes back if it gets no one.
    local grab = states.Attack4
    local grabbed = grab.OnEndState
    function grab.OnEndState(self, name, ...)
        grabbed(self, name, ...)
        if name ~= "Capture" then
            comes_back(self)
        end
    end

    -- It catches somebody for him to strike. By itself it held them until his own scene started.
    local hold = states.Capture
    local holds, held = hold.OnBeginState, hold.OnEndState
    function hold.OnBeginState(self, ...)
        holds(self, ...)
        self.mirageHolds = LONGEST
    end
    function hold.OnUpdate(self)
        if self.nStep == 0 then
            Entity.SetMotion(self.myHandle, self.MOT_ATK5_IN, -1)
            self.nStep = 1
        elseif self.nStep == 1 then
            self.mirageHolds = self.mirageHolds - Entity.GetFrameRate(self.myHandle)
            if self.mirageHolds <= 0 or Player.IsDamageFlagCapture(self.playerHandle) ~= true then
                let_go(self)
                Entity.SetMotion(self.myHandle, self.MOT_ATK5_OUT, -1)
                self.nStep = 2
            end
        elseif Entity.IsMotionEnd(self.myHandle) then
            self:GotoState("Idling")
        end
    end
    function hold.OnEndState(self, ...)
        let_go(self)
        held(self, ...)
        comes_back(self)
    end

    local goto_state = class.GotoState
    function class.GotoState(self, name, ...)
        local busy = (self.bCapture and self:GetState() == "Attack2") or self.mirageHolds
        if busy and name ~= "Dead" and name ~= "Capture" then
            return
        end
        return goto_state(self, name, ...)
    end
    local destroyed = class.OnDestroy
    function class.OnDestroy(self, ...)
        let_go(self)
        if destroyed then
            return destroyed(self, ...)
        end
    end
end

Fight.bosses.b52ex00 = {      -- Terra-Xehanort III, with the Guardian
    attacks = {
        guardian_fists = "Attack0", ground_wave = "Attack1", guardian_dive = "Attack2",
        dark_orbs = "Attack3", guardian_grab = "Attack4", combo = "Attack5", sonic_rush = "Attack6",
    },
    quiet = {"Idling", "MoveIdling", "Move", "LRMove"},
    voices = 108,
    parts = {"ushiroHandle"},
    ready = empties_its_list,
    more_health = true,
    mend = function(states, class)
        -- In the story only one plays, and some of his moves went for them without looking.
        function class.GetTargetHandle(self)
            self.playerHandle = Player.GetHandle()
            self.targetHandle = Enemy.SearchAttackEntity(self.myHandle, SEARCH_TYPE_NEAR)
        end
        -- The Guardian is there from the start, whatever a guest is told of first. Nobody sees it
        -- until he calls it in the scene that presents him, or the battle starts.
        local init, every_frame = class.OnInit, class.OnUpdate
        function class.OnInit(self, ...)
            init(self, ...)
            local none = self.vZero
            self:setupUshiro(Entity.CreateEntity("b56ex00", none, none, self.myHandle))
            self.insUshiro:AlphaFade(0, 1)
            self.playerHandle = Player.GetHandle()
            self.mirageCalls = Entity.GetMotionIndex(self.myHandle, "414")
        end
        local setup = class.setupUshiro
        function class.setupUshiro(self, handle)
            setup(self, handle)
            guardian_for_each(getmetatable(self.insUshiro).__index)
        end
        function class.OnUpdate(self, ...)
            local guardian = self.insUshiro
            guardian.targetHandle = self.targetHandle
            if self.mirageCalls then
                local calls = Entity.GetCurrentMotion(self.myHandle) == self.mirageCalls
                if calls then
                    Entity.SetMotion(self.ushiroHandle, guardian.MOT_APPEAR, -1)
                end
                if calls or self:GetState() ~= "Standby" then
                    self.mirageCalls = nil
                    guardian:AlphaFade(self.bStatusAir and 1 or 0, 16)
                end
            end
            return every_frame(self, ...)
        end
        -- When he has little health left he does nothing but grab, for a scene with a command to
        -- press that changes his own room and is for one player. Here there is no such scene: he
        -- strikes whoever the Guardian holds, and goes on with the battle.
        local think = class.thinkAttack
        function class.thinkAttack(self, ...)
            local guardian = self.insUshiro
            local damage = guardian.getDLDamage
            function guardian.getDLDamage() return 0 end
            return guarded(function() guardian.getDLDamage = damage end, think, self, ...)
        end
        local LONGEST = 3 * FRAMES   -- To get to whom it holds.
        local goes, going = states.Capture.OnBeginState, states.Capture.OnUpdate
        function states.Capture.OnBeginState(self, ...)
            goes(self, ...)
            self.targetHandle = Player.GetHandle()   -- Whom it holds in the host's game.
            self.mirageGoes = LONGEST
        end
        function states.Capture.OnUpdate(self, ...)
            self.mirageGoes = self.mirageGoes - Entity.GetFrameRate(self.myHandle)
            if self.mirageGoes <= 0 or self.insUshiro:GetState() ~= "Capture" then
                self.insKeyBlade:AlphaFade(0, 16)
                self:GotoState("Idling")
                return
            end
            return going(self, ...)
        end
        -- It falls with him, also where the news of an earlier blow came after that of his end.
        local falls = states.Dead.OnBeginState
        function states.Dead.OnBeginState(self, ...)
            falls(self, ...)
            if self.insUshiro:GetState() ~= "Dead" then
                self.insUshiro:GotoState("Dead")
            end
        end
        local function nothing() end
        states.Attack7 = {
            OnBeginState = function(self)
                self.bDualLimit, self.bStatusAir = false, true
                self.insKeyBlade:AlphaFade(0, 16)
            end,
            OnUpdate = function(self)
                self:GotoState("Idling")
            end,
            OnEndState = nothing,
        }
    end,
}

Fight.bosses.b30ex00 = {      -- Braig
    waits_in = "Appear",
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
    mend = function(states, class)
        -- Before each blow of his first part he goes, and the game is seen through his eyes with
        -- all of it slowed down. That is for one player: with more, everybody would be slowed and
        -- lose their own view, and a guest, told of the blow before the camera ends, kept it. Then
        -- only the one he goes for sees it, with a camera that lasts without slowing anything. The
        -- others see his eyes in the dark. Later he is seen, and he strikes.
        local GONE, SEEN, STARTS = 2.5 * FRAMES, 0.7 * FRAMES, 8   -- Left until the blow.
        local STRIKES = {Battole1Rush = {"302"}, Scratich1 = {"304", 1, -1}, Scratich11 = {"305", 1, -1}}
        -- By its name: the numbers that his script starts with are not those of his animations, and
        -- with one that he has not got his neck, which he turns in each frame, never stops.
        local function motion(self, name)
            return Entity.GetMotionIndex(self.myHandle, name)
        end
        local EYES, BODY, ANGLE, NEAREST = 28, 2, 80, 3   -- His bone, the player's, degrees, metres.
        local from, to, black = FVECTOR3.new(0, 0, 0), FVECTOR3.new(0, 0, 0), FVECTOR3.new(0, 0, 0)
        local function stop_seeing(self)
            local view = self.mirageView
            if view then
                self.mirageView = nil
                Camera.CameraDestroy(view.camera)
                DeleteFisheyeLens(self.myHandle)
                Script.SettingFog(black, view.fog_near, view.fog_far)
                self.cameraEndTimer = -1   -- His own takes the red away.
            end
        end
        local function see(self, left)   -- From here to the player, faster and faster.
            if left <= SEEN or self.targetHandle ~= Player.GetHandle() then
                return stop_seeing(self)
            end
            Entity.GetWorldPos(from, self.myHandle, EYES)
            Entity.GetWorldPos(to, self.targetHandle, BODY)
            local x, y, z = to:getx() - from:getx(), to:gety() - from:gety(), to:getz() - from:getz()
            local far = Math.Sqrt(x * x + y * y + z * z)
            local done = (GONE - left) / (GONE - SEEN)
            local near = far > NEAREST and done * done * (1 - NEAREST / far) or 0
            from:set(from:getx() + x * near, from:gety() + y * near, from:getz() + z * near)
            local view = self.mirageView
            if not view then
                view = {fog_near = Script.GetFogNear(), fog_far = Script.GetFogFar()}
                view.camera = Camera.CameraCreate(from, to)
                self.mirageView = view
                Camera.SetCameraViewAngle(view.camera, ANGLE * PI / 180)
                Camera.SetViewCollision(view.camera, true)
                Script.SettingFog(black, view.fog_near * 5, view.fog_far * 9)
                self.cameraStep, self.cameraEndTimer = 1, left - SEEN   -- His own makes it red.
            end
            Camera.CameraSetPos(view.camera, from)
            Camera.CameraSetView(view.camera, to)
        end
        local function face(self)
            Entity.TurnTargetYDegree(self.myHandle, self.targetHandle, 180)
        end
        local function show(self, frames)
            Entity.SetupModelFade(self.myHandle, 0, 1, frames)
            Entity.EnableLockon(self.myHandle, 1)
        end
        local function start_strike(self, name)
            self.mirageStruck = name
            local strike = STRIKES[name]
            if strike then
                self:setMotionNoCheck(motion(self, strike[1]), strike[2], strike[3])
            end
        end
        local before = states.FormerStep
        local begin, update, finish = before.OnBeginState, before.OnUpdate, before.OnEndState
        function before.OnBeginState(self)
            self.mirageComes = with_others(self) and GONE or nil
            self.mirageStruck = nil
            begin(self)
            if self.mirageComes then
                self.gameSpeed, self.nextState = 1, nil
                self:SetEyeLight()
            end
        end
        function before.OnUpdate(self)
            if not self.mirageComes then
                return update(self)
            end
            local was = self.mirageComes
            local left = was - Entity.GetFrameRate(self.myHandle)
            self.mirageComes = left
            face(self)
            see(self, left)
            if was > SEEN and left <= SEEN then
                show(self, 20)
            end
            if was > STARTS and left <= STARTS then
                self.nextState = self.stack:pop(1)
                start_strike(self, self.nextState)
            end
            if left <= 0 then
                self:GotoState(self.nextState)
            end
        end
        function before.OnEndState(self)
            stop_seeing(self)
            if self.camera ~= nil and self.camera ~= NULL_HANDLE then
                self:DeleteAttackCamera()
                self.cameraEndTimer = -1
                DeleteFisheyeLens(self.myHandle)
            end
            finish(self)
        end
        -- The game is slowed down for a player who is alone, and for nobody else. Only these of his
        -- own bring it back to its speed: a script may choose another, and he may die in the middle.
        -- Once it is back he says nothing more: at the end it is the Arena that slows it down.
        -- (He may be in two rounds, and the game's own order is under his first one's.)
        local him, slowed_by = nil, false
        Fight.game_speed = Fight.game_speed or Script.SetPlaySpeed
        function Script.SetPlaySpeed(speed)
            if speed >= 1 then
                if slowed_by == him then
                    slowed_by = false
                    Fight.game_speed(1)
                end
            elseif him and not with_others(him) then
                slowed_by = him
                Fight.game_speed(speed)
            end
        end
        for _, name in ipairs({"OnDead", "OnDestroy"}) do
            local ended = class[name]
            class[name] = function(self, ...)
                him = self
                stop_seeing(self)
                Script.SetPlaySpeed(1)
                return ended(self, ...)
            end
        end
        local RUNS_SLOW = {FormerStep = true, RushAttack1 = true, Battole1Rush = true, ScratichFast1 = true,
            ScratichFast11 = true, Scratich1 = true, Scratich11 = true, TailAttack1 = true}
        local SEES = {FormerStep = true, RushAttack1 = true}
        local every_frame = class.OnUpdate
        function class.OnUpdate(self, ...)
            him = self
            if self.mirageView and not (self.mirageComes and SEES[self:GetState()]) then
                stop_seeing(self)
            end
            if slowed_by == self and not RUNS_SLOW[self:GetState()] then
                self.gameSpeed = 1
                Script.SetPlaySpeed(1)
            end
            -- He goes round on the walls unseen, and it is the state after that one that shows him. If
            -- it is another, or the news of it came so late that it was over, he is shown here.
            local state = self:GetState()
            if self.mirageOnWalls and state ~= "WallNow" and state ~= "WallEnd" then
                Entity.SetupModelFade(self.myHandle, 0, 1, 30)
                states.WallEnd.OnEndState(self)
            end
            self.mirageOnWalls = state == "WallNow"
            return every_frame(self, ...)
        end
        -- The others set their own animation. A guest may be told of this one from anywhere.
        local charge = states.Battole1Rush.OnBeginState
        function states.Battole1Rush.OnBeginState(self)
            if network_guest(self) and self.mirageStruck ~= "Battole1Rush" then
                start_strike(self, "Battole1Rush")
            end
            charge(self)
        end
        -- The rush that a script may ask for, the same.
        local rush = states.RushAttack1
        local rushes = rush.OnUpdate
        function rush.OnUpdate(self)
            if self.step == 0 and with_others(self) then
                Entity.SetupModelFade(self.myHandle, 0, 0, -1)
                self:SetEyeLight()
                self.Speed, self.mirageComes, self.step = 0, GONE, 1
            elseif self.step == 1 and self.mirageComes then
                local was = self.mirageComes
                self.mirageComes = was - Entity.GetFrameRate(self.myHandle)
                face(self)
                see(self, self.mirageComes)
                if was > SEEN and self.mirageComes <= SEEN then
                    show(self, 20)
                end
                if self.mirageComes <= 0 then
                    self.mirageComes, self.step = nil, 2
                    self:setMotion(motion(self, "037"))
                end
            else
                rushes(self)
            end
        end
        local rushed = rush.OnEndState
        function rush.OnEndState(self)
            self.mirageComes = nil
            stop_seeing(self)
            if self.camera ~= nil and self.camera ~= NULL_HANDLE then
                self:DeleteAttackCamera()
                self.cameraEndTimer = -1
            end
            Entity.SetupModelFade(self.myHandle, 0, 1, 3)
            rushed(self)
            Entity.EnableBodyColl(self.myHandle, 1)
        end
        -- His second part starts with a scene of his room: its cameras, and where he and the
        -- player stand in it. Here he only changes, and roars. The rest of its start and its end is
        -- kept: he may come to it out of the dark, and they are what lets him be seen, aimed at and hit.
        -- And so is what lifts the dark as he roars, in the same place of his own as the scene.
        local scene = states.NextBattleSetup
        goes_on_in_battle(scene)
        local starts, goes_on, ends = scene.OnBeginState, scene.OnUpdate, scene.OnEndState
        local NO_PART_OF_THE_SCENE = 7   -- It has up to the sixth.
        function scene.OnBeginState(self)
            starts(self)
            self:setMotionNoCheck(motion(self, "012"), 1, 1)
            self.mirageRoars, self.step = 120, NO_PART_OF_THE_SCENE
        end
        function scene.OnUpdate(self)
            goes_on(self)
            self.mirageRoars = self.mirageRoars - Entity.GetFrameRate(self.myHandle)
            if self.mirageRoars <= 0 then
                self:GotoState("Idling")
            end
        end
        function scene.OnEndState(self)
            ends(self)
            self:changeTexAnim()
        end
        -- And so does the last one, in which he fills the room with fog and with others like him.
        goes_on_in_battle(states.ToPhantom)
    end,
}

Fight.bosses.b01he00 = {      -- Hades
    waits_in = "Standby",
    attacks = {
        fire_claws = "FingernailofFire", mega_fire = "MegaFire", crossing_blades = "BladesCrossing",
        freeze = "Freeze",
    },
    quiet = {"Idling", "Move", "Search", "Watching"},
    voices = 116,
    more_health = true,
    mend = function(states)
        -- As he falls he tells the Ice Titan, who is not in these fights.
        for _, part in ipairs({"OnBeginState", "OnUpdate"}) do
            local action = states.Dead[part]
            states.Dead[part] = function(self, ...)
                local get = EntityManager.GetEntity
                function EntityManager.GetEntity(...)
                    return get(...) or {}
                end
                return guarded(function() EntityManager.GetEntity = get end, action, self, ...)
            end
        end
    end,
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

-- The cove of the crocodile. The game knows who swims there from the ground under them, which it does
-- not look at for the characters of the others, nor a guest's for the enemies.
-- Which map it is the client says: the game has one number for all those of the story.
local COVE, UNDER = 105, -0.25
local function in_the_cove()
    return Fight.map == COVE
end
local game_knows = Entity.IsSwim
function Entity.IsSwim(body)
    local swims = game_knows(body)
    if swims or body == nil or body == NULL_HANDLE or body == Player.GetHandle() or not in_the_cove() then
        return swims
    end
    local place = FVECTOR3.new(0, 0, 0)
    Entity.GetLocalPos(place, body)
    return place:gety() < UNDER
end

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
        local jump, sea = states.Jump, states.SinkSea
        local leaps, lands = jump.OnBeginState, jump.OnUpdate
        function jump.OnBeginState(self, ...)
            return in_the_cove() and leaps(self, ...) or nil
        end
        function jump.OnUpdate(self, ...)
            if in_the_cove() then
                return lands(self, ...)
            end
            self:GotoState("Idling")
        end
        -- In the water he waits for the crocodile to throw him out, and it may not be there: then he
        -- comes out in the same way, by himself.
        local WAITS = 5 * FRAMES
        local falls_in, swims = sea.OnBeginState, sea.OnUpdate
        function sea.OnBeginState(self, ...)
            self.mirageSwims = 0
            return falls_in(self, ...)
        end
        function sea.OnUpdate(self, ...)
            swims(self, ...)
            self.mirageSwims = self.mirageSwims + Entity.GetFrameRate(self.myHandle)
            local other = Enemy.SearchEnemy(self.myHandle, "b02pp00", SEARCH_TYPE_NEAR)
            if self.mirageSwims > WAITS and (other == nil or other == NULL_HANDLE) then
                self:GotoState("FlyUp")
            end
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
    -- From half of its health on, it is out of sight for half a minute each time it takes off, and
    -- that may start again before it ends. It says so where it chooses what to do, and a guest does
    -- not choose: it is told of the first half, which is enough to know when each one started.
    tells = function(self)
        return self.predatorTimer > 900
    end,
    hears = function(self, started)
        if started and (not self.mirageStarted or self.predatorTimer <= 600) then
            self.predatorTimer, self.predatorStep = 1800, 0
        elseif not started and self.predatorTimer > 1200 then
            self.predatorTimer = 1
        end
        self.mirageStarted = started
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

-- ---- The ones that were made for their own room: they know where its walls and its furniture are,
-- and fight nowhere else (FightPack.h and arena.py say in which).

-- In the story a scene follows their end, and their scripts do nothing of it. Here they fall.
local function falls(states, air, ground)
    local dead = states.Dead
    local begins, goes_on = dead.OnBeginState, dead.OnUpdate
    function dead.OnBeginState(self, ...)
        begins(self, ...)
        Entity.ClearSpeed(self.myHandle)
        Entity.EnableGravity(self.myHandle, 1)
        Entity.EnableBgColl(self.myHandle, 1)
        self.mirageFalls = not Entity.IsGround(self.myHandle)
        Entity.SetMotion(self.myHandle, self.mirageFalls and air or ground)
    end
    function dead.OnUpdate(self, ...)
        if self.mirageFalls and Entity.IsGround(self.myHandle) then
            self.mirageFalls = false
            Entity.SetMotion(self.myHandle, ground)
        end
        return goes_on(self, ...)
    end
end

-- What a script does to the player of its game, for the one that the boss goes for.
local function about_its_target(space, name)
    local action = space[name]
    space[name] = function(self, ...)
        local target, own = self.targetHandle, Player.GetHandle
        if target == nil or target == NULL_HANDLE or target == own() then
            return action(self, ...)
        end
        function Player.GetHandle()
            return target
        end
        return guarded(function() Player.GetHandle = own end, action, self, ...)
    end
end

Fight.bosses.b03sb00 = {      -- Maleficent, as a dragon
    attacks = {
        bite = "Bite", throw = "Throwing", firaga_breath = "FiragaBreath", earthquake = "EarthShake",
        flare_storm = "FlareStorm", flight = "Hurling",
    },
    quiet = {"Idling", "Idling2"},
    idle = "Idling",
    ready = empties_its_list,
    more_health = true,
    mend = function(states)
        falls(states, 13, 14)
        -- In the story one can stand on it while it flies. The others would not know of it.
        local flies = states.Hurling.OnBeginState
        function states.Hurling.OnBeginState(self, ...)
            local ride = Entity.EnableRideColl
            function Entity.EnableRideColl() end
            return guarded(function() Entity.EnableRideColl = ride end, flies, self, ...)
        end
    end,
}

-- Of his ten faces only one is him. Each game makes the others, which nobody is told of.
local FACES, FOUND = 10, 7
local function faces_vanish(self)
    for which = 0, FACES - 1 do
        local one = self.ProliferationHandle[which]
        if one.handle and one.handle ~= NULL_HANDLE then
            Entity.SetMotionWithSameCheck(one.handle, 3)   -- It is gone when this one ends.
        end
        one.handle, one.MotRandFlag = NULL_HANDLE, 0
    end
end

Fight.bosses.b10sw00 = {      -- The Spirit of the Magic Mirror
    attacks = {
        faces = "Facial_serge", giant_face = "Giganticcimpact", falling_face = "Facial_press",
        endless_mirrors = "Infinit_Wall", fireballs = "Ninja_attack", rising_face = "Rising_press",
    },
    quiet = {"Idling"},
    idle = "Idling",
    voices = 139,
    ready = empties_its_list,
    more_health = true,
    -- Somebody hit the true face, and the others are over.
    tells = function(self)
        return self:GetState() == "Facial_serge" and self.step == FOUND
    end,
    hears = function(self, found)
        if found and self:GetState() == "Facial_serge" and self.step ~= FOUND then
            faces_vanish(self)
            self.step, self.WorkTime = FOUND, 180
        end
    end,
    mend = function(states, class)
        -- All of them stand round the one he goes for, and look at them; and he is the same one of
        -- the ten for everybody.
        local faces = states.Facial_serge
        for _, part in ipairs({"OnBeginState", "OnUpdate"}) do
            about_its_target(faces, part)
        end
        local starts, ends = faces.OnBeginState, faces.OnEndState
        function faces.OnBeginState(self, ...)
            starts(self, ...)
            self.MyFacialID = self.change_count % (FACES - 2)
        end
        function faces.OnEndState(self, ...)
            faces_vanish(self)
            return ends(self, ...)
        end
        -- They go round, and a guest's true one is where the host's was a moment ago: the others
        -- keep their distance from it, or it would be easy to tell.
        local stands = class.SetCirclePosition
        local RADIUS, APART = 15, PI * 2 / FACES
        function class.SetCirclePosition(self, handle, ...)
            if network_guest(self) and handle ~= self.myHandle then
                local middle, place = FVECTOR3.new(0, 0, 0), FVECTOR3.new(0, 0, 0)
                Entity.GetWorldPos(middle, Player.GetHandle())
                Entity.GetWorldPos(place, self.myHandle)
                FVECTOR3.Sub(place, place, middle)
                place:sety(0)
                if place:length() > RADIUS / 2 then
                    self.mirageTurned = Math.Atan2(place:getz(), place:getx()) / APART - self.MyFacialID
                end
                local one = EntityManager:GetEntity(handle)
                if one and self.mirageTurned then
                    one.angle = one.id + self.mirageTurned
                end
            end
            return stands(self, handle, ...)
        end
        -- He comes out of the floor in front of the camera, which is only known of one's own player.
        local comes_out = class.SetRishingOutPos
        function class.SetRishingOutPos(self)
            if self.targetHandle == Player.GetHandle() then
                return comes_out(self)
            end
            local BEHIND = 4
            local camera = Camera.GetPlayerCameraPos
            function Camera.GetPlayerCameraPos(out)
                local turned = FVECTOR3.new(0, 0, 0)
                Entity.GetRot(turned, self.targetHandle)
                Entity.GetWorldPos(out, self.targetHandle)
                out:set(out:getx() - BEHIND * Math.Sin(turned:gety()), out:gety(),
                    out:getz() - BEHIND * Math.Cos(turned:gety()))
            end
            return guarded(function() Camera.GetPlayerCameraPos = camera end, comes_out, self)
        end
        -- He sinks into the floor at the end, as he does to go somewhere else.
        local dies = states.Dead.OnBeginState
        function states.Dead.OnBeginState(self, ...)
            dies(self, ...)
            Entity.ClearSpeed(self.myHandle)
            self:setWallFlag(6)
            self:setFacialFlag(0)
            self:AuraControler(2)
            self.srcScale, self.dstScale, self.scaleTimer, self.exec = self.scale, 1, 30, false
            Entity.EnableGravity(self.myHandle, 1)
            Entity.EnableBgColl(self.myHandle, 1)
            Entity.SetMotion(self.myHandle, 8)
        end
    end,
}

-- Where Lucifer climbs, as its script numbers it, and how it jumps there.
local SHELVES = {1, 22, 33, 4, 5, 6, 2, 3}
local JUMPS = {   -- Gravity, strength, speed and from how far.
    [1] = {0.075, 1.2, 15, 11}, [22] = {0.1, 1.2, 10, 12}, [33] = {0.075, 1.2, 10, 9},
    [4] = {0.075, 1.3, 15, 9}, [5] = {0.075, 1.3, 15, 12}, [6] = {0.075, 1.3, 15, 12},
}
local function shelf_number(self)
    for number, shelf in ipairs(SHELVES) do
        if shelf == self.Workstand_ID then
            return number
        end
    end
    return 0
end

Fight.bosses.b20cd00 = {      -- Lucifer
    attacks = {
        spin = "SpinAttack", big_spin = "SpinAttackEx", swipe = "Approach_attack", charge = "Rushattack",
    },
    quiet = {"Idling", "Move_Walk", "Move_Run"},
    idle = "Idling",
    voices = 120,
    ready = empties_its_list,
    more_health = true,
    mend = function(states, class)
        about_its_target(class, "CheckPlayerEnshrining")
        about_its_target(class, "CheckWorkstand_Rest")
        -- Ventus can hang on to it with a command that only its own mission has.
        local hit = class.OnDamage
        function class.OnDamage(self, ...)
            self.RodeoInAttackFlag = 0
            return hit(self, ...)
        end
        -- To which place it goes is by chance, and it has gone wherever a guest's had not been told of.
        -- The number goes with that of its states (counts_marks).
        local chooses = class.SelectWorkstand
        function class.SelectWorkstand(self, ...)
            if not network_guest(self) then
                return chooses(self, ...)
            end
        end
        for _, state in pairs(states) do
            local begins = state.OnBeginState
            function state.OnBeginState(self, ...)
                if not network_guest(self) then
                    self.mirageMarks = shelf_number(self)
                    return begins(self, ...)
                end
                local shelf = SHELVES[self.mirageToldMarks or 0] or
                    (self.Workstand_ID ~= 0 and self.Workstand_ID) or SHELVES[1]
                local jump = JUMPS[shelf]
                self.Workstand_ID = shelf
                if jump then
                    self.JumpTime, self.JumpMax = 0, 5
                    self.Gravity, self.JumpPow, self.JumpSpeedRate, self.WorkstandDist = unpack(jump)
                end
                return begins(self, ...)
            end
        end
    end,
}

-- The one that goes round Captain Hook. It bites who swims, as far from the middle as the water goes.
local NEAREST, FARTHEST = 10 ^ 2, 20 ^ 2
local function who_swims(self, captain)
    local middle, best, far = FVECTOR3.new(0, 0, 0), NULL_HANDLE, nil
    for _, player in ipairs({Player.GetPlayers()}) do
        if player ~= 0 and player ~= NULL_HANDLE and Entity.IsSwim(player) then
            local out = Entity.CalcDistanceXZSq(player, middle)
            local away = Entity.CalcDistanceXZSq(self.myHandle, player)
            if out >= NEAREST and out <= FARTHEST and (far == nil or away < far) then
                best, far = player, away
            end
        end
    end
    return captain ~= nil and captain ~= NULL_HANDLE and Entity.IsSwim(captain) and captain or best
end

Fight.bosses.b02pp00 = {      -- The Crocodile
    attacks = {bite = "Bite"},
    quiet = {"Swim", "Idling"},
    idle = "Swim",
    mend = function(states, class)
        function class.GetTargetBite(self)
            return who_swims(self, Enemy.SearchEnemy(self.myHandle, "b01pp00", SEARCH_TYPE_NEAR))
        end
        -- It sinks, waits for a good moment and comes up under them: when that is, a guest is told with
        -- the number of its states (counts_marks), and where, with its place.
        local bite, SINKS, WAITS, BITES, FADES = states.Bite, 1, 2, 4, 30
        local begins, goes_on = bite.OnBeginState, bite.OnUpdate
        function bite.OnBeginState(self, ...)
            self.mirageBites, self.mirageAfter = self.mirageToldMarks or 0, 0
            return begins(self, ...)
        end
        function bite.OnUpdate(self, ...)
            if not network_guest(self) then
                local before = self.step
                goes_on(self, ...)
                if before ~= BITES and self.step == BITES then
                    self.mirageMarks = (self.mirageMarks or 0) % 99 + 1
                end
                return
            end
            if (self.mirageToldMarks or 0) ~= self.mirageBites then
                self.mirageBites, self.mirageAfter, self.step = self.mirageToldMarks, 0, BITES
                self.myPos:set(0, 0, 0)
                Entity.SetDispOffset(self.myHandle, self.myPos)
                Entity.SetMotion(self.myHandle, "300")
                Entity.SetAlpha(self.myHandle, 1)
            elseif self.step < SINKS then
                goes_on(self, ...)
            elseif self.step == SINKS then
                goes_on(self, ...)
                self.step = self.step > SINKS and WAITS or self.step
            elseif self.step == BITES and Entity.IsMotionEnd(self.myHandle) then
                -- It goes down again, and the host says in a moment whether it is done.
                self.mirageAfter = self.mirageAfter + Entity.GetFrameRate(self.myHandle)
                if self.mirageAfter > FADES / 2 then
                    self.step = SINKS
                    Entity.SetTimer(self.myHandle, FADES)
                    Entity.SetupModelFade(self.myHandle, 1, 0, FADES)
                end
            end
        end
    end,
}

Fight.bosses.b20ls00 = {      -- Experiment 221
    attacks = {
        shock = "Electroshock", lightning = "Lightning", discharge = "ElectricalDischarge",
        electric_ball = "ElectricBall", blasters = "BlasterMode",
    },
    quiet = {"AirMove", "Wander"},
    idle = "AirMove",
    voices = 142,
    ready = function(self)
        self.stack:clear()
        self.stack:push("AirMove")
        self.stack:push("StartAirMove")
    end,
    more_health = true,
    mend = function(states, class)
        falls(states, 12, 14)
        -- These two are for the floor: from the air it comes down first.
        for _, name in ipairs({"Electroshock", "ElectricalDischarge"}) do
            local state = states[name]
            local begins = state.OnBeginState
            function state.OnBeginState(self, ...)
                Entity.EnableGravity(self.myHandle, 1)
                return begins(self, ...)
            end
        end
        -- While it is in the blasters nobody sees it or can hit it. That ended with its last step,
        -- which a guest may not get to; and the blasters would go on without it.
        local inside = states.BlasterMode
        local comes_out = inside.OnEndState
        function inside.OnEndState(self, ...)
            comes_out(self, ...)
            Entity.EnableDamageColl(self.myHandle, 1)
            Entity.EnableLockonAndShooton(self.myHandle, 1)
            Entity.EnableBodyColl(self.myHandle, 1)
            for _, blaster in ipairs(self.blaster) do
                local state = blaster:GetState()
                if not network_guest(blaster) and (state == "Idling" or state == "TenShot" or state == "Attack") then
                    blaster:GotoState("Wait")
                end
            end
        end
        -- The two are in this script too, each with states of its own.
        local init = class.OnInit
        function class.OnInit(self, ...)
            init(self, ...)
            local kind = getmetatable(self.blaster[1]).__index
            if not rawget(kind, "mirageFollows") then
                rawset(kind, "mirageFollows", true)
                follow_host(kind)
            end
        end
    end,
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

-- ---- In step with the host's.
-- The news say in which move the boss is, not how far. A blow stops him for a moment in one game
-- and not in another, and then a guest's vanished late, came to sight where he had been and leapt
-- from there to whoever he was striking. So he counts the marks of his move (each animation, and
-- where he vanishes and appears), the host's count goes with that of his states (GetChangeCount,
-- GotoStateIndex), and a guest's waits at a mark for the host's or hurries to where that one is.
-- With them goes one more thing that a boss tells of himself, with yes or no (tells, hears).
local MARK, MOST_MARKS, TOLD = 65536, 99, 100    -- (The game's numbers are exact up to 16777216.)
local MARK_SECONDS = 0.6

local function behind(me)
    local body = me.body
    return me.marks ~= nil and not me.alone and body.mirageTold == body.change_count and
        body.mirageToldMarks > me.marks
end

local function mark(me)
    if not me.marks or not coroutine.running() then
        return
    end
    local body = me.body
    me.marks = me.marks + 1
    body.mirageMarks = me.marks < MOST_MARKS and me.marks or MOST_MARKS
    if is_host(body) or me.alone or me.marks > MOST_MARKS then
        return
    end
    local left = MARK_SECONDS * FRAMES
    while not (body.mirageTold == body.change_count and body.mirageToldMarks >= me.marks) do
        left = left - me.frames
        if left <= 0 or (me.doubts or 0) > 1 then   -- His move is another, or his game counts none.
            me.alone, me.doubts = true, (me.doubts or 0) + 1
            return
        end
        coroutine.yield()
    end
end

-- Braig and Hades can be aimed at from when they see that the battle started. Where the host's
-- started a moment before, the news took a guest's out of there first, and he never could be.
local function can_be_aimed_at(class, waits)
    local state = class.states[waits]
    local ends = state and state.OnEndState
    if state then
        function state.OnEndState(self, ...)
            Entity.EnableLockonAndShooton(self.myHandle, 1)
            return ends and ends(self, ...)
        end
    end
end

local function counts_marks(class, known)
    local count, follow = class.GetChangeCount, class.GotoStateIndex
    if not count or not follow then
        return
    end
    function class.GetChangeCount(self)
        if not is_host(self) then
            return count(self)
        end
        local marks = (self.mirageMarks or 0) + (known.tells and known.tells(self) and TOLD or 0)
        return count(self) + marks * MARK
    end
    function class.GotoStateIndex(self, index, told)
        self.mirageTold = told % MARK
        local marks = (told - self.mirageTold) / MARK
        if known.hears then
            known.hears(self, marks >= TOLD)
        end
        marks = marks % TOLD
        self.mirageToldMarks = marks
        local me = rawget(self, "mirageMe")
        if me and marks > 0 then
            me.doubts = 0
        end
        return follow(self, index, self.mirageTold)
    end
end

-- ---- Time.

-- me:wait(1.5): the boss goes on as it is for that many seconds.
function Me:wait(seconds)
    local left = seconds * FRAMES
    while not behind(self) do
        left = left - self.frames
        coroutine.yield()
        if left <= 0 then
            return
        end
    end
end

-- me:repeat_for(2, function() me:face_player(3) end): does it all the time for so many
-- seconds. If the function returns true, it stops there.
function Me:repeat_for(seconds, action)
    local left = seconds * FRAMES
    while left > 0 and not behind(self) do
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
    mark(self)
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
    while not behind(self) do
        coroutine.yield()
        if Entity.IsMotionEnd(self.handle) then
            return
        end
    end
end

function Me:play_and_wait(name, speed)
    self:play(name, speed)
    self:wait_animation()
end

-- me:wait_frame(26): until the animation gets there, to strike or shoot at the right moment.
function Me:wait_frame(frame)
    while not behind(self) do
        coroutine.yield()
        if Entity.GetMotionNowFrame(self.handle) >= frame or Entity.IsMotionEnd(self.handle) then
            return
        end
    end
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
    mark(me)   -- (A guest's is where the host's row says: in the one that brings this.)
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
    mark(self)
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

-- The normal enemies that were made for the story, each by a state that only it has: Jellyshade,
-- Prize Pod, Blobmob, Shadow, Neoshadow and Darkball. The others were made for the Arena, they
-- know about other players already, and the same goes for a copy of each.
local FOR_ONE_PLAYER = {"PoisonPowder", "Evade", "NewJerry", "JumpScratch", "ZigzagStep", "Ranbu"}
local function needs_nothing(boss, class)
    if string.sub(boss.name, 1, 1) ~= "m" then
        return false
    end
    for _, state in ipairs(FOR_ONE_PLAYER) do
        if class.states and class.states[state] then
            return false
        end
    end
    return true
end

-- The Shadow and the Neoshadow sink into the floor, come to the player like that and rise to
-- strike. Each game chose by itself when to rise, and the news of the blow found a guest's still
-- flat, which it then was for as long as it took to sink again; or it stood there, up already, while
-- the host's was still coming. A guest's rises when the host's does, and nothing leaves it flat.
local function rises_with_the_host(class)
    local RISES_IN = 10
    local sunk, comes = class.states.ShadowMove, class.UpdateShadowMove
    if sunk == nil or comes == nil or class.SetupShadow == nil then
        return
    end
    function class.UpdateShadowMove(self)
        local not_there_yet = comes(self)
        return not_there_yet or network_guest(self)
    end
    local ends = sunk.OnEndState
    function sunk.OnEndState(self)
        ends(self)
        local from, to = self.srcScale:gety(), self.dstScale:gety()
        if to < 1 then
            self:SetupShadow(to + (from - to) * self.scaleTimer / self.scaleTime, 1, RISES_IN)
        end
    end
end

-- The Darkball is gone for good when the one it goes for is far away. Here it is there to be
-- beaten: it comes to them instead, turned into darkness, as it does when they are closer. Nobody
-- sees it or can hit it then, until it strikes; and if it is told to do something else before, as
-- when they fall, it comes out of it first.
local function comes_in_the_dark(class)
    local dark, strikes = class.states.DarkCnage, class.states.DarkAttack
    if class.states.AttackSelect == nil or dark == nil or strikes == nil then
        return
    end
    local STAYS = {DarkCnage = true, DarkMove = true, DarkAttack = true, Disappear = true, Dead = true}
    for name, state in pairs(class.states) do
        if type(state) == "table" and state.OnBeginState and not STAYS[name] then
            local starts = state.OnBeginState
            function state.OnBeginState(self, ...)
                if self.mirageDark then
                    strikes.OnEndState(self)   -- All it needs to be hit again.
                    Entity.SetupModelFade(self.myHandle, 0, 1, 10)
                    self.mirageDark = nil
                end
                starts(self, ...)
            end
        end
    end
    local turns, comes_out = dark.OnEndState, strikes.OnBeginState
    function dark.OnEndState(self, ...)
        turns(self, ...)
        self.mirageDark = true
    end
    function strikes.OnBeginState(self, ...)
        self.mirageDark = nil
        comes_out(self, ...)
    end
    local goto_state = class.GotoState
    function class.GotoState(self, name, ...)
        if name == "Disappear" and self:GetState() == "AttackSelect" then
            name = "DarkCnage"
        end
        return goto_state(self, name, ...)
    end
end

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
