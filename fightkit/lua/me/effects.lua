-- Effects of your own, which the game has not got. The fight's text says which:
--
--     effects: dark_flame, burst
--
-- and each is a text beside it, dark_flame.effect, with PNG pictures of yours (effects.py, in
-- FightKit, tells all that it can say).

local OWN = {on = NOTHING, at_player = false, at = NOTHING, forward = 0, left = 0, height = 0,
    angle = 0, size = 1, seconds = NOTHING, stays = false, number = 0}
local FIRST_TAG = 100000   -- (The scripts of the online mod number theirs from one.)
local next_tag = FIRST_TAG
local Own = {}
Own.__index = Own

local function ask(own, words)
    pcall(Bullet.CreateEffectBullet, own.rides or 0, "KH1FX", own.file .. " " .. words)
end
local function new_own(boss, name, number)
    local file = boss.effects[name]
    if not file then
        local names = {}
        for known in pairs(boss.effects) do
            names[#names + 1] = known
        end
        table.sort(names)
        error('the fight has no effect "' .. tostring(name) .. '"; its "effects:" line says '
            .. (names[1] and table.concat(names, ", ") or "none"), 3)
    end
    next_tag = next_tag + 1
    return setmetatable({file = file, number = number or 0, tag = next_tag}, Own)
end
local function put(own, x, y, z, turn)
    ask(own, own.number .. " " .. x .. " " .. y .. " " .. z .. " " .. turn .. " " .. own.tag)
end

-- local flame = me:own_effect("dark_flame"): where the boss is, and with its front to his. It
-- stops when the move ends, unless stays = true: then, when he does. What it has already let
-- out goes in its own time.
--   on = "center"          it goes with him, on that bone: "Root" is his feet; "center", his
--                          middle; the hands and the rest have names of their own in each boss
--   at_player = true       where the player is
--   at = {5, 0, -3}        a place of the map
--   forward, left, height  metres from there; angle, degrees to a side. (On a bone, only height.)
--   size = 2               twice as large
--   seconds = 3            for that long
--   number = 12            which one, of a file of kh1fx with many
function Me:own_effect(name, given)
    local o = options(given, OWN, "me:own_effect")
    local own = new_own(self.boss, name, o.number)
    if o.on then
        local bone = Entity.GetBoneIndex(self.handle, o.on)
        if type(bone) ~= "number" or bone < 0 then
            error('he has no bone "' .. tostring(o.on) .. '"', 2)
        end
        own.rides = self.handle
        ask(own, "on " .. own.number .. " " .. own.tag .. " " .. o.height .. " " .. bone)
    else
        local x, y, z
        if o.at then
            x, y, z = o.at[1], o.at[2], o.at[3]
        elseif o.at_player and has_target(self.body) then
            x, y, z = self:player_position()
        else
            x, y, z = self:position()
        end
        local facing = vector("facing")
        Entity.GetRot(facing, self.handle)
        local turn = facing:gety() + o.angle * PI / 180
        local sine, cosine = Math.Sin(turn), Math.Cos(turn)
        put(own, x + sine * o.forward + cosine * o.left, y + o.height,
            z + cosine * o.forward - sine * o.left, turn)
    end
    if o.size ~= 1 then
        own:resize(o.size)
    end
    own.stays, own.frames = o.stays, o.seconds and o.seconds * FRAMES or nil
    self.owned[#self.owned + 1] = own
    return own
end

function Own:move(x, y, z)        -- flame:move(5, 0, -3), to a place of the map.
    ask(self, "move " .. self.tag .. " " .. x .. " " .. y .. " " .. z)
end
function Own:resize(size)         -- flame:resize(2), twice as large as it is made.
    ask(self, "scale " .. self.tag .. " " .. size)
end
function Own:spin(degrees)        -- flame:spin(90), degrees a second round itself.
    ask(self, "spin " .. self.tag .. " " .. degrees * PI / 180 / FRAMES)
end
function Own:fade(seconds)        -- flame:fade(1), all of it goes out in that time.
    ask(self, "fade " .. self.tag .. " " .. (seconds or 1) * FRAMES)
    self.over = true
end
function Own:stop()               -- flame:stop(), no more of it comes.
    if not self.over then
        ask(self, "end " .. self.tag)
        self.over = true
    end
end

-- Each frame, those that are for a time; and when a move ends, or he does, those that were his.
local function tend(me, ends)
    local owned = me.owned
    for at = #owned, 1, -1 do
        local own = owned[at]
        if own.frames then
            own.frames = own.frames - me.frames
        end
        if ends == "all" or (ends == "move" and not own.stays) or (own.frames and own.frames <= 0) then
            own:stop()
        end
        if own.over then
            table.remove(owned, at)
        end
    end
end
