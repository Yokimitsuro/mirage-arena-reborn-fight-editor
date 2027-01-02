-- The normal enemies that were made for the story, each by a state that only it has: Jellyshade,
-- Prize Pod, Blobmob, Shadow, Neoshadow and Darkball. The others were made for the Arena, they
-- know about other players already, and the same goes for a copy of each.
local FOR_ONE_PLAYER = {"PoisonPowder", "Evade", "NewJerry", "JumpScratch", "ZigzagStep", "Ranbu"}
local function needs_nothing(boss, class)
    if string.sub(boss.name, 1, 1) ~= "m" then
        return false
    end
    for _, state in ipairs(FOR_ONE_PLAYER) do
        if class.states and class.states[state] then
            return false
        end
    end
    return true
end

-- The Shadow and the Neoshadow sink into the floor, come to the player like that and rise to
-- strike. Each game chose by itself when to rise, and the news of the blow found a guest's still
-- flat, which it then was for as long as it took to sink again; or it stood there, up already, while
-- the host's was still coming. A guest's rises when the host's does, and nothing leaves it flat.
local function rises_with_the_host(class)
    local RISES_IN = 10
    local sunk, comes = class.states.ShadowMove, class.UpdateShadowMove
    if sunk == nil or comes == nil or class.SetupShadow == nil then
        return
    end
    function class.UpdateShadowMove(self)
        local not_there_yet = comes(self)
        return not_there_yet or network_guest(self)
    end
    local ends = sunk.OnEndState
    function sunk.OnEndState(self)
        ends(self)
        local from, to = self.srcScale:gety(), self.dstScale:gety()
        if to < 1 then
            self:SetupShadow(to + (from - to) * self.scaleTimer / self.scaleTime, 1, RISES_IN)
        end
    end
end

-- The Darkball is gone for good when the one it goes for is far away. Here it is there to be
-- beaten: it comes to them instead, turned into darkness, as it does when they are closer. Nobody
-- sees it or can hit it then, until it strikes; and if it is told to do something else before, as
-- when they fall, it comes out of it first.
local function comes_in_the_dark(class)
    local dark, strikes = class.states.DarkCnage, class.states.DarkAttack
    if class.states.AttackSelect == nil or dark == nil or strikes == nil then
        return
    end
    local STAYS = {DarkCnage = true, DarkMove = true, DarkAttack = true, Disappear = true, Dead = true}
    for name, state in pairs(class.states) do
        if type(state) == "table" and state.OnBeginState and not STAYS[name] then
            local starts = state.OnBeginState
            function state.OnBeginState(self, ...)
                if self.mirageDark then
                    strikes.OnEndState(self)   -- All it needs to be hit again.
                    Entity.SetupModelFade(self.myHandle, 0, 1, 10)
                    self.mirageDark = nil
                end
                starts(self, ...)
            end
        end
    end
    local turns, comes_out = dark.OnEndState, strikes.OnBeginState
    function dark.OnEndState(self, ...)
        turns(self, ...)
        self.mirageDark = true
    end
    function strikes.OnBeginState(self, ...)
        self.mirageDark = nil
        comes_out(self, ...)
    end
    local goto_state = class.GotoState
    function class.GotoState(self, name, ...)
        if name == "Disappear" and self:GetState() == "AttackSelect" then
            name = "DarkCnage"
        end
        return goto_state(self, name, ...)
    end
end
