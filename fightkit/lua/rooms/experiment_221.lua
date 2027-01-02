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
