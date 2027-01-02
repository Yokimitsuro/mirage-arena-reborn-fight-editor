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
