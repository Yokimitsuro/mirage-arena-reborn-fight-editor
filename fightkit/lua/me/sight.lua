-- Out of sight and out of reach.

local function solid(me, yes)
    local on = yes and 1 or 0
    Entity.EnableDamageColl(me.handle, on)
    Entity.EnableBodyColl(me.handle, on)
    Entity.EnableLockonAndShooton(me.handle, on)
end

local function fade(me, from, to, seconds)
    Entity.SetupModelFade(me.handle, from, to, seconds * FRAMES)
    for _, part in ipairs(me.boss.known.parts) do
        local handle = me.body[part]
        if handle ~= nil and handle ~= NULL_HANDLE then
            Entity.SetupModelFade(handle, from, to, seconds * FRAMES)
        end
    end
end

-- me:vanish(0.3): fades away in that time. Nobody can hit it until it appears.
function Me:vanish(seconds)
    if self.undo.vanished then
        return
    end
    mark(self)
    solid(self, false)
    fade(self, 1, 0, seconds or 0.15)
    until_the_end(self, "vanished", function()
        solid(self, true)
        fade(self, 0, 1, self.fading or 0.15)
    end)
end

function Me:appear(seconds)
    self.fading = seconds
    undo(self, "vanished")
    self.fading = nil
end

-- me:untouchable(true): hits do nothing to it. me:unstoppable(true): they hurt it but do not
-- stop what it is doing. With false, as before.
function Me:untouchable(yes)
    if yes == false then
        undo(self, "untouchable")
        return
    end
    Enemy.EnableInvincible(self.handle, 1)
    until_the_end(self, "untouchable", function()
        Enemy.EnableInvincible(self.handle, 0)
    end)
end

function Me:unstoppable(yes)
    if yes == false then
        undo(self, "unstoppable")
        return
    end
    Enemy.EnableNoDamageReaction(self.handle, 1)
    until_the_end(self, "unstoppable", function()
        Enemy.EnableNoDamageReaction(self.handle, 0)
    end)
end

-- me:floating(true): it does not fall.
function Me:floating(yes)
    if yes == false then
        undo(self, "floating")
        return
    end
    Entity.EnableGravity(self.handle, 0)
    until_the_end(self, "floating", function()
        Entity.EnableGravity(self.handle, 1)
    end)
end
