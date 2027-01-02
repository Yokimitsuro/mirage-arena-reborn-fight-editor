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
