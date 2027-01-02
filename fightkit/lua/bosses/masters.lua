-- Masters Eraqus and Xehanort.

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
