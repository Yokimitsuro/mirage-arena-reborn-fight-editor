-- The large Unversed of the story.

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
