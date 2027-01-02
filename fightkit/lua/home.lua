-- The places that some scripts of the story know by heart are of their own rooms, counted from
-- the middle. In a fight, the middle is where the boss was placed.
local function is_vector(value)
    local ran, x = pcall(function() return value:getx() end)
    return ran and type(x) == "number"
end

local function shift(vector, home, way)
    vector:set(vector:getx() + home.x * way, vector:gety() + home.y * way, vector:getz() + home.z * way)
end

-- The game's functions that take or give a place, as if the map's middle were the boss's home.
local function from_there(home)
    local list = {}
    local function instead(space, name, how)
        if space[name] then
            list[#list + 1] = {space, name, how(space[name])}
        end
    end
    for _, name in ipairs({"GetWorldPos", "GetWorldPos2"}) do
        instead(Entity, name, function(own)
            return function(out, ...)
                own(out, ...)
                shift(out, home, -1)
            end
        end)
    end
    -- In which of what they are given the place is.
    local function takes(space, name, at)
        instead(space, name, function(own)
            return function(...)
                local given = {...}
                if not is_vector(given[at]) then
                    return own(...)
                end
                shift(given[at], home, 1)
                local result = own(...)
                shift(given[at], home, -1)
                return result
            end
        end)
    end
    for _, name in ipairs({"SetLocalPos", "SetOldLocalPos", "CalcDistance", "CalcDistanceSq", "CalcDistanceXZ",
        "CalcDistanceXZSq", "CalcDirection", "TurnTargetDegree", "TurnTargetYDegree"}) do
        takes(Entity, name, 2)
    end
    takes(Entity, "SetEffect", 4)
    takes(Bullet, "CreateBullet", 2)
    takes(Entity, "CreateEntity", 2)
    instead(Collision, "IntersectRayBg", function(own)
        return function(out, kind, from, to, ...)
            shift(from, home, 1)
            shift(to, home, 1)
            local result = own(out, kind, from, to, ...)
            shift(from, home, -1)
            shift(to, home, -1)
            if out ~= from and out ~= to then
                shift(out, home, -1)
            end
            return result
        end
    end)
    return list
end

-- Its home, and what it does in its room's own places, from there. And what it makes that is only
-- for its own fight, left out.
local function give_home(known, class)
    local function wrapped(action)
        return function(self, ...)
            local home = self.mirageHome
            if not home or self.mirageThere or (home.x == 0 and home.y == 0 and home.z == 0) then
                return action(self, ...)
            end
            local list = from_there(home)
            self.mirageThere = list   -- One inside another: once.
            swap(list)
            return guarded(function()
                swap(list)
                self.mirageThere = nil
            end, action, self, ...)
        end
    end
    -- The state that comes after is not seen from there, unless it is another of them.
    local goto_state = known.from_home and class.GotoState
    if goto_state then
        function class.GotoState(self, ...)
            local list = self.mirageThere
            if not list then
                return goto_state(self, ...)
            end
            swap(list)
            self.mirageThere = nil
            return guarded(function()
                self.mirageThere = list
                swap(list)
            end, goto_state, self, ...)
        end
    end
    for name in pairs(known.from_home or {}) do
        local state = class.states[name]
        if class[name] then
            class[name] = wrapped(class[name])
        elseif state then
            for _, part in ipairs({"OnBeginState", "OnUpdate"}) do
                state[part] = state[part] and wrapped(state[part])
            end
        end
    end
    -- In the story there is only one to go for, and some scripts do not look for more.
    for _, state in pairs(known.goes_for_everybody and class.states or {}) do
        local begin = state.OnBeginState
        function state.OnBeginState(self, ...)
            begin(self, ...)
            if is_host(self) and self.targetHandle == Player.GetHandle() then
                self.targetHandle = Enemy.SearchAttackEntity(self.myHandle, SEARCH_TYPE_NEAR)
            end
        end
    end
    local init = class.OnInit
    function class.OnInit(self, handle, ...)
        local place = FVECTOR3.new(0, 0, 0)
        Entity.GetWorldPos(place, handle)
        local home = {x = place:getx(), y = place:gety(), z = place:getz()}
        self.mirageHome = home
        local create = Bullet.CreateBullet
        function Bullet.CreateBullet(name, ...)
            if known.without and known.without[name] then
                return NULL_HANDLE
            end
            return create(name, ...)
        end
        guarded(function() Bullet.CreateBullet = create end, init, self, handle, ...)
        if known.places then
            known.places(self, function(x, y, z)
                return FVECTOR3.new(home.x + x, home.y + y, home.z + z)
            end)
        end
    end
end
