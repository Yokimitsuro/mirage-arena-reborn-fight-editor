-- Vanitas, in the three ways that the story has him.

Fight.bosses.b10ex00 = {      -- Vanitas
    attacks = {
        combo = "SuccessionAttack1", second_combo = "SuccessionAttack2", dark_firaga = "DarkFiraga",
        dark_thundaga = "DarkThundaga", shadow_dive = "ShadowDiving",
        falling_strike = "WarpAttack1", dark_cannon = "WarpAttack2",
    },
    answers = {cartwheel = "Cartwheel", jump_back = "BackhandsSpringJump", warp = "Warp1"},
    quiet = {"Idling", "TargetMove", "Search1", "Search2", "Wander"},
    motions = {idle = "010", run = "040", combo = "300"},
    voices = 104,
    ready = empties_its_list,
    more_health = true,
}

Fight.bosses.b11ex00 = {      -- Vanitas at the end of Ventus's story
    attacks = {
        combo = "SuccessionAttack", cross_discharge = "XDisCharge", dark_thundaga = "DarkThundaga",
        dark_splicer = "DarkSplicer1GroundBattle", dark_axis = "DarkAxisGroundBattle",
    },
    answers = {cartwheel = "Cartwheel", jump_back = "BackhandsSpringJump"},
    quiet = {"Idling"},
    motions = {idle = "010", run = "040", combo = "300"},
    voices = 105,
    ready = empties_its_list,
    more_health = true,
    mend = function(_, class)
        -- In the story his room breaks when he has no health left, and the two go on in the air, in
        -- a battle of duels that is for Ventus alone. Here he falls as the others do.
        local falls = class.OnDead
        function class.OnDead(self, ...)
            self.airBattle = true
            return guarded(function() self.airBattle = false end, falls, self, ...)
        end
        -- The floor of that room comes with him, and the one of the map is there already.
        local init = class.OnInit
        function class.OnInit(self, ...)
            local create = Entity.CreateEntity
            function Entity.CreateEntity()
                return NULL_HANDLE
            end
            return guarded(function() Entity.CreateEntity = create end, init, self, ...)
        end
        -- What the game tells him of those duels.
        function class.OnMessage() end
    end,
}

Fight.bosses.b63ex00 = {      -- Vanitas and Ventus in one
    attacks = {
        combo = "SuccessionAttack2", dark_thundaga = "DarkThundaga", light_pillars = "GrandCross",
        ultimate_charge = "UltimateCharge", shadow_dive = "ShadowDiving", falling_strike = "WarpAttack2",
    },
    answers = {cartwheel = "Cartwheel", jump_back = "BackhandsSpringJump", warp = "Warp2"},
    quiet = {"Idling", "TargetWalk", "TargetMove", "Wander"},
    motions = {idle = "010", combo = "300"},
    voices = 104,
    ready = empties_its_list,
    more_health = true,
    mend = function(states)
        comes_up_with_the_hosts(states.ShadowDiving)
    end,
}
