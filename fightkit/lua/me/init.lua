-- "me": the boss, inside one of its moves.
local Me = {}
Me.__index = Me

-- What a move changes goes back to how it was when the move ends, however it ends.
local function until_the_end(me, what, restore)
    if not me.undo[what] then
        me.undo[what] = restore
    end
end
local function undo(me, what)
    local restore = me.undo[what]
    me.undo[what] = nil
    if restore then
        restore()
    end
end
