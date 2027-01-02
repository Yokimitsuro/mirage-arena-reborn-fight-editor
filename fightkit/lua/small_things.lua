-- Small things that what follows is made with.
local vectors = {}
local function vector(name, x, y, z)   -- One for each use: the game keeps none of them.
    local v = vectors[name]
    if not v then
        v = FVECTOR3.new(0, 0, 0)
        vectors[name] = v
    end
    v:set(x or 0, y or 0, z or 0)
    return v
end

local function is_host(self)
    return not Entity.HasNetGameHandle(self.myHandle) or Enemy.IsNetworkMaster(self.myHandle) ~= false
end

local function has_target(self)
    return self.targetHandle ~= nil and self.targetHandle ~= NULL_HANDLE
end

-- A line in the log of the mod (bbspspnet_log.txt), once each.
local function report(boss, text)
    if boss.told[text] then
        return
    end
    boss.told[text] = true
    pcall(Bullet.CreateEffectBullet, 0, "KH1FX", "log " .. boss.file .. ": " .. text)
end

-- The whole part of a number.
local function whole(number)
    return number - number % 1
end

local function set_of(list)
    local set = {}
    for _, name in pairs(list or {}) do
        set[name] = true
    end
    return set
end

-- What a function of ours is given in braces, and what it may be.
local function options(given, allowed, what)
    given = given or {}
    if type(given) ~= "table" then
        error(what .. " takes its options in braces: { ... }", 3)
    end
    for name in pairs(given) do
        if allowed[name] == nil then
            local names = {}
            for known in pairs(allowed) do
                names[#names + 1] = known
            end
            table.sort(names)
            error(what .. ' has no "' .. tostring(name) .. '"; it has ' .. table.concat(names, ", "), 3)
        end
    end
    return setmetatable({}, {__index = function(_, name)
        if given[name] ~= nil then
            return given[name]
        end
        return allowed[name]
    end})
end
local NOTHING = false   -- An option that is not there unless it is given.
