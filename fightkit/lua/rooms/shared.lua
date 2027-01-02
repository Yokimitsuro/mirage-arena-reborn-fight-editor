-- The ones that were made for their own room: they know where its walls and its furniture are,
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
