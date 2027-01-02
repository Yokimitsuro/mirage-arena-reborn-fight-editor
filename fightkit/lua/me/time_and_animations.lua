-- Time, and the boss's animations.

-- me:wait(1.5): the boss goes on as it is for that many seconds.
function Me:wait(seconds)
    local left = seconds * FRAMES
    while not behind(self) do
        left = left - self.frames
        coroutine.yield()
        if left <= 0 then
            return
        end
    end
end

-- me:repeat_for(2, function() me:face_player(3) end): does it all the time for so many
-- seconds. If the function returns true, it stops there.
function Me:repeat_for(seconds, action)
    local left = seconds * FRAMES
    while left > 0 and not behind(self) do
        if action() then
            return true
        end
        left = left - self.frames
        coroutine.yield()
    end
    return false
end

-- ---- Animations. By their name ("walk", in boss.motions) or by the game's own ("030").

function Me:play(name, speed)
    name = self.boss.motions[name] or name
    local motion = self.motions[name]
    if motion == nil then
        motion = Entity.GetMotionIndex(self.handle, name)
        self.motions[name] = motion
    end
    if type(motion) ~= "number" or motion < 0 then
        error('there is no animation "' .. tostring(name) .. '"', 2)
    end
    mark(self)
    Entity.SetMotion(self.handle, motion)
    if self.playing_speed ~= (speed or 1) then
        self.playing_speed = speed or 1
        Entity.SetMotionSpeed(self.handle, self.playing_speed)
        until_the_end(self, "speed", function()
            self.playing_speed = 1
            Entity.SetMotionSpeed(self.handle, 1)
        end)
    end
    self.has_played, self.posing = true, false
end

-- Some animations take it along: those of a combo go forward. After this they do not, until the
-- move or the scene ends, or me:stay_put(false). In a scene that is how it starts.
function Me:stay_put(yes)
    if yes == false then
        return undo(self, "place")
    end
    until_the_end(self, "place", function()
        Entity.SetRootMoveScale(self.handle, 1, 1, 1)
    end)
    Entity.SetRootMoveScale(self.handle, 0, 1, 0)   -- (Up and down it does: it jumps.)
end

function Me:wait_animation()
    while not behind(self) do
        coroutine.yield()
        if Entity.IsMotionEnd(self.handle) then
            return
        end
    end
end

function Me:play_and_wait(name, speed)
    self:play(name, speed)
    self:wait_animation()
end

-- me:wait_frame(26): until the animation gets there, to strike or shoot at the right moment.
function Me:wait_frame(frame)
    while not behind(self) do
        coroutine.yield()
        if Entity.GetMotionNowFrame(self.handle) >= frame or Entity.IsMotionEnd(self.handle) then
            return
        end
    end
end
