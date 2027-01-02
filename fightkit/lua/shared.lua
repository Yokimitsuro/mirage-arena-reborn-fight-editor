-- What more than one of the bosses needs to play with others.

-- Calls something, and then after(), also when it fails.
local function guarded(after, ...)
    local results = {pcall(...)}
    after()
    if not results[1] then
        error(results[2], 0)
    end
    return unpack(results, 2)
end

-- Other functions of the game's instead of its own, each as {space, name, function}; or back.
local function swap(list)
    for _, one in ipairs(list) do
        local space, name = one[1], one[2]
        space[name], one[3] = one[3], space[name]
    end
end

-- Whether somebody else plays. The game answers with three, and no one where there are fewer. A
-- guest is never alone, although the character of the host may not be there yet.
local function with_others(self)
    local _, second, third = Player.GetPlayers()
    return network_guest(self) or (second ~= nil and second ~= 0 and second ~= NULL_HANDLE) or
        (third ~= nil and third ~= 0 and third ~= NULL_HANDLE)
end

-- The cameras that a state of a story boss has are for the one it goes for: the others keep
-- theirs. A state has them only to look at, and goes on when they end.
local function only_its_target_sees(state)
    for _, part in ipairs({"OnBeginState", "OnUpdate"}) do
        local action = state[part]
        state[part] = function(self, ...)
            if self.targetHandle == Player.GetHandle() then
                return action(self, ...)
            end
            local create = Camera.CreateExusiaCamera
            function Camera.CreateExusiaCamera()
                return NULL_HANDLE
            end
            return guarded(function() Camera.CreateExusiaCamera = create end, action, self, ...)
        end
    end
end

-- A scene in the middle of the battle: the screen goes dark, the players are hidden and held, and
-- the cameras look at a place of the boss's own room. Who is told late of its start, or early of
-- its end, would be left like that. Here all of it is left out, and the boss does the rest where he
-- is, as if the scene had been seen.
local function goes_on_in_battle(state)
    local function nothing() end
    local function done() return true end
    local function none() return NULL_HANDLE end
    for _, part in ipairs({"OnBeginState", "OnUpdate", "OnEndState"}) do
        local action = state[part]
        state[part] = function(self, ...)
            local list = {
                {Camera, "CreateExusiaCamera", none}, {Player, "ResetCamera", nothing},
                {Player, "NotifyEventStart", nothing}, {Player, "NotifyEventEnd", nothing},
                {Script, "StartFadeOut", nothing}, {Script, "IsEndFadeOut", done},
                {Script, "StartFadeIn", nothing}, {Script, "IsEndFadeIn", done},
                {Script, "DisablePauseChecker", nothing}, {Script, "EnablePauseChecker", nothing},
                {Script, "SetSceneColor", nothing}, {Entity, "SetLocalPos", nothing},
                {Entity, "SetOldLocalPos", nothing}, {Entity, "SetRot", nothing},
            }
            swap(list)
            return guarded(function() swap(list) end, action, self, ...)
        end
    end
end

-- Vanitas swims under the floor as a shadow, and comes up when he is right under the one he goes
-- for. A guest's is where the host's was a moment ago, and may never get that close: it stayed down
-- there for seconds while the host's was already striking. For it, somewhat further is close enough.
local function comes_up_with_the_hosts(state)
    local CLOSE, NEAR_ENOUGH = 0.5, 1.5 * 1.5
    local goes_on = state.OnUpdate
    function state.OnUpdate(self)
        local apart = Entity.CalcDistanceXZSq
        if network_guest(self) then
            function Entity.CalcDistanceXZSq(...)
                local far = apart(...)
                return far > NEAR_ENOUGH and far or CLOSE
            end
        end
        return guarded(function() Entity.CalcDistanceXZSq = apart end, goes_on, self)
    end
end
