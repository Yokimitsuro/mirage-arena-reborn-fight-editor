-- Captain Hook and Peter Pan.

-- The cove of the crocodile. The game knows who swims there from the ground under them, which it does
-- not look at for the characters of the others, nor a guest's for the enemies.
-- Which map it is the client says: the game has one number for all those of the story.
local COVE, UNDER = 105, -0.25
local function in_the_cove()
    return Fight.map == COVE
end
local game_knows = Entity.IsSwim
function Entity.IsSwim(body)
    local swims = game_knows(body)
    if swims or body == nil or body == NULL_HANDLE or body == Player.GetHandle() or not in_the_cove() then
        return swims
    end
    local place = FVECTOR3.new(0, 0, 0)
    Entity.GetLocalPos(place, body)
    return place:gety() < UNDER
end

Fight.bosses.b01pp00 = {      -- Captain Hook
    attacks = {
        stab = "RushStab", crossed_cuts = "RushXCutting", jump_cut = "JumpCutting",
        many_stabs = "DisturbStab", small_bombs = "PresentBombSmall", big_bomb = "PresentBombLarge",
    },
    answers = {guard = "Guard", evade = "Evade", step_back = "BackStep", anger = "Angry"},
    quiet = {"Idling", "TargetMove", "Step", "LosingBreath"},
    voices = 131,
    ready = empties_its_list,
    more_health = true,
    mend = function(states)
        -- Below the ground of his room there is the sea, and he jumps out of it to the deck. Other
        -- maps have their ground lower, and nothing of that.
        local jump, sea = states.Jump, states.SinkSea
        local leaps, lands = jump.OnBeginState, jump.OnUpdate
        function jump.OnBeginState(self, ...)
            return in_the_cove() and leaps(self, ...) or nil
        end
        function jump.OnUpdate(self, ...)
            if in_the_cove() then
                return lands(self, ...)
            end
            self:GotoState("Idling")
        end
        -- In the water he waits for the crocodile to throw him out, and it may not be there: then he
        -- comes out in the same way, by himself.
        local WAITS = 5 * FRAMES
        local falls_in, swims = sea.OnBeginState, sea.OnUpdate
        function sea.OnBeginState(self, ...)
            self.mirageSwims = 0
            return falls_in(self, ...)
        end
        function sea.OnUpdate(self, ...)
            swims(self, ...)
            self.mirageSwims = self.mirageSwims + Entity.GetFrameRate(self.myHandle)
            local other = Enemy.SearchEnemy(self.myHandle, "b02pp00", SEARCH_TYPE_NEAR)
            if self.mirageSwims > WAITS and (other == nil or other == NULL_HANDLE) then
                self:GotoState("FlyUp")
            end
        end
    end,
}

Fight.bosses.b20pp00 = {      -- Peter Pan
    attacks = {
        stab = "Attack1", flying_stab = "Attack2", spin = "Attack3", dive = "Attack4",
    },
    quiet = {"Idling", "Move", "BeforeAttackIdling"},
    voices = 130,
    ready = empties_its_list,
    more_health = true,
    from_home = {Move = true},
}
