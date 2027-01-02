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
