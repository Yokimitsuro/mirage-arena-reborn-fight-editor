-- Effects of the game's, sounds, health, luck and what comes afterwards.

-- me:effect("B015_ISS_00_0"): where the boss is. on = "center" keeps it on that bone; file,
-- the one it is in, when it is not the boss's own.
function Me:effect(name, given)
    local o = options(given, {file = self.boss.name, on = NOTHING, height = 0}, "me:effect")
    local zero = vector("zero")
    if o.on then
        return Entity.AttachEffect(self.handle, o.file, name, o.on, zero, zero)
    end
    local x, y, z = self:position()
    return Entity.SetEffect(self.handle, o.file, name, vector("effect", x, y + o.height, z), zero)
end

function Me:sound(number)
    local x, y, z = self:position()
    Enemy.PlaySe(self.handle, number, vector("sound", x, y, z))
end

function Me:voice(number, bank)
    local x, y, z = self:position()
    Sound.PlayVoice(bank or self.boss.voices or 0, number, 1, vector("sound", x, y, z), SE_OPT_ALWAYS)
end

function Me:shake_camera()
    Camera.QuakeV(50, 0.5, 12)
end

-- ---- Health and luck.

function Me:health()   -- In hundredths of the whole.
    return Enemy.GetHp(self.handle) / Enemy.GetHpMax(self.handle) * EVERYTHING
end

function Me:heal(hundredths)
    if is_host(self.body) then
        Enemy.AddHp(self.handle, Enemy.GetHpMax(self.handle) * hundredths / EVERYTHING)
    end
end

-- The same numbers for everybody in the room: they come from the count of the boss's moves.
-- The game's Lua keeps numbers with some seven digits: these stay well under that.
local function luck(me)
    me.dice = (me.dice * 75 + 74) % 65537
    return me.dice / 65537
end

function Me:chance(hundredths)   -- me:chance(30): true three times out of ten.
    return luck(self) * EVERYTHING < hundredths
end

function Me:between(low, high)   -- Any number between those two.
    return low + (high - low) * luck(self)
end

function Me:pick(...)            -- One of them.
    return (select(1 + whole(luck(self) * select("#", ...)), ...))
end

-- ---- Afterwards.

-- me:then_do("combo"): the move that comes right after this one.
function Me:then_do(name)
    self.next_move = name
end
