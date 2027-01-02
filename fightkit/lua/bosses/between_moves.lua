-- What many of the story's bosses do next is in a list of their own, or nowhere: after a move that the
-- script asked for, they wait as they do after one of theirs.
local function empties_its_list(self)
    self.stack:clear()
    self.stack:push("Idling")
end
