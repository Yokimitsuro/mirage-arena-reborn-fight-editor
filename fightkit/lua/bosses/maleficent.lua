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
