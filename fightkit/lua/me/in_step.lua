-- In step with the host's.
-- The news say in which move the boss is, not how far. A blow stops him for a moment in one game
-- and not in another, and then a guest's vanished late, came to sight where he had been and leapt
-- from there to whoever he was striking. So he counts the marks of his move (each animation, and
-- where he vanishes and appears), the host's count goes with that of his states (GetChangeCount,
-- GotoStateIndex), and a guest's waits at a mark for the host's or hurries to where that one is.
-- With them goes one more thing that a boss tells of himself, with yes or no (tells, hears).
local MARK, MOST_MARKS, TOLD = 65536, 99, 100    -- (The game's numbers are exact up to 16777216.)
local MARK_SECONDS = 0.6

local function behind(me)
    local body = me.body
    return me.marks ~= nil and not me.alone and body.mirageTold == body.change_count and
        body.mirageToldMarks > me.marks
end

local function mark(me)
    if not me.marks or not coroutine.running() then
        return
    end
    local body = me.body
    me.marks = me.marks + 1
    body.mirageMarks = me.marks < MOST_MARKS and me.marks or MOST_MARKS
    if is_host(body) or me.alone or me.marks > MOST_MARKS then
        return
    end
    local left = MARK_SECONDS * FRAMES
    while not (body.mirageTold == body.change_count and body.mirageToldMarks >= me.marks) do
        left = left - me.frames
        if left <= 0 or (me.doubts or 0) > 1 then   -- His move is another, or his game counts none.
            me.alone, me.doubts = true, (me.doubts or 0) + 1
            return
        end
        coroutine.yield()
    end
end

-- Braig and Hades can be aimed at from when they see that the battle started. Where the host's
-- started a moment before, the news took a guest's out of there first, and he never could be.
local function can_be_aimed_at(class, waits)
    local state = class.states[waits]
    local ends = state and state.OnEndState
    if state then
        function state.OnEndState(self, ...)
            Entity.EnableLockonAndShooton(self.myHandle, 1)
            return ends and ends(self, ...)
        end
    end
end

local function counts_marks(class, known)
    local count, follow = class.GetChangeCount, class.GotoStateIndex
    if not count or not follow then
        return
    end
    function class.GetChangeCount(self)
        if not is_host(self) then
            return count(self)
        end
        local marks = (self.mirageMarks or 0) + (known.tells and known.tells(self) and TOLD or 0)
        return count(self) + marks * MARK
    end
    function class.GotoStateIndex(self, index, told)
        self.mirageTold = told % MARK
        local marks = (told - self.mirageTold) / MARK
        if known.hears then
            known.hears(self, marks >= TOLD)
        end
        marks = marks % TOLD
        self.mirageToldMarks = marks
        local me = rawget(self, "mirageMe")
        if me and marks > 0 then
            me.doubts = 0
        end
        return follow(self, index, self.mirageTold)
    end
end
