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
