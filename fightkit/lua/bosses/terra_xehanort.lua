-- Terra-Xehanort, in his three forms, and his Guardian.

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
