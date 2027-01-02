Fight.bosses.b03sb00 = {      -- Maleficent, as a dragon
    attacks = {
        bite = "Bite", throw = "Throwing", firaga_breath = "FiragaBreath", earthquake = "EarthShake",
        flare_storm = "FlareStorm", flight = "Hurling",
    },
    quiet = {"Idling", "Idling2"},
    idle = "Idling",
    ready = empties_its_list,
    more_health = true,
    mend = function(states)
        falls(states, 13, 14)
        -- In the story one can stand on it while it flies. The others would not know of it.
        local flies = states.Hurling.OnBeginState
        function states.Hurling.OnBeginState(self, ...)
            local ride = Entity.EnableRideColl
            function Entity.EnableRideColl() end
            return guarded(function() Entity.EnableRideColl = ride end, flies, self, ...)
        end
    end,
}
