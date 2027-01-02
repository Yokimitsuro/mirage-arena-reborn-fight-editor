-- Hades and Zack, each by himself.

Fight.bosses.b01he00 = {      -- Hades
    waits_in = "Standby",
    attacks = {
        fire_claws = "FingernailofFire", mega_fire = "MegaFire", crossing_blades = "BladesCrossing",
        freeze = "Freeze",
    },
    quiet = {"Idling", "Move", "Search", "Watching"},
    voices = 116,
    more_health = true,
    mend = function(states)
        -- As he falls he tells the Ice Titan, who is not in these fights.
        for _, part in ipairs({"OnBeginState", "OnUpdate"}) do
            local action = states.Dead[part]
            states.Dead[part] = function(self, ...)
                local get = EntityManager.GetEntity
                function EntityManager.GetEntity(...)
                    return get(...) or {}
                end
                return guarded(function() EntityManager.GetEntity = get end, action, self, ...)
            end
        end
    end,
}

Fight.bosses.b40he00 = {      -- Zack
    attacks = {
        combo = "ComboAttack", light_wave = "Hakougeki", climb_hazard = "Climbhazard",
    },
    answers = {jump_back = "BackJump", short_jump_back = "BackJump_Short"},
    quiet = {"Idling", "Move", "Approache"},
    ready = function(self)
        self.stack:clear()
        self.stack:push("Move")
    end,
    more_health = true,
}
Fight.bosses.b30he00 = Fight.bosses.b40he00      -- Zack, in the dark
