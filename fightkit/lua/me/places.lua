-- Where things are, and how he goes there. Distances are in the game's metres: a character is under two tall.

function Me:distance()
    return has_target(self.body) and Entity.CalcDistanceXZ(self.handle, self.body.targetHandle) or 0
end

function Me:position()
    local at = vector("position")
    Entity.GetWorldPos(at, self.handle)
    return at:getx(), at:gety(), at:getz()
end

function Me:player_position()
    if not has_target(self.body) then
        return self:position()
    end
    local at = vector("player")
    Entity.GetWorldPos(at, self.body.targetHandle)
    return at:getx(), at:gety(), at:getz()
end

-- me:look_for("near") or me:look_for("far"): whom the move is for. Near is who hurts him most
-- and, while nobody does, the nearest.
function Me:look_for(which)
    self.body.targetHandle = Enemy.SearchAttackEntity(self.handle,
        which == "far" and SEARCH_TYPE_FAR or SEARCH_TYPE_NEAR)
end

-- me:face_player(): turns to the player at once; me:face_player(5), five degrees a frame.
function Me:face_player(degrees)
    if has_target(self.body) then
        Entity.TurnTargetYDegree(self.handle, self.body.targetHandle, degrees or 180)
    end
end

-- ---- Moving about. Speeds are in metres a second.

local function push(me, sideways, up, forward)
    local speed = vector("speed", sideways / FRAMES, up / FRAMES, forward / FRAMES)
    until_the_end(me, "movement", function()
        Entity.ClearSpeed(me.handle)
    end)
    if up ~= 0 then
        Entity.CalcVelocity(me.handle, speed)
    else
        Entity.CalcVelocityXZ(me.handle, speed)
    end
end

function Me:stop()
    self.undo.movement = nil
    Entity.ClearSpeed(self.handle)
end

-- me:walk_to_player{speed = 4, stop_at = 2, seconds = 3, animation = "walk"}
-- True if it got there, false if the time was over.
function Me:walk_to_player(given)
    local o = options(given, {speed = 4, stop_at = 2, seconds = 5, animation = "walk", turn = 6},
        "me:walk_to_player")
    if o.animation then
        self:play(o.animation)
    end
    local arrived = self:repeat_for(o.seconds, function()
        self:face_player(o.turn)
        if self:distance() <= o.stop_at then
            return true
        end
        push(self, 0, 0, o.speed)
    end)
    self:stop()
    return arrived
end

-- me:dash{speed = 20, seconds = 0.4}: straight on, or with sideways = 20 to its left.
function Me:dash(given)
    local o = options(given, {speed = 20, sideways = 0, seconds = 0.4, animation = NOTHING}, "me:dash")
    if o.animation then
        self:play(o.animation)
    end
    self:repeat_for(o.seconds, function()
        push(self, o.sideways, 0, o.speed)
        return Entity.IsWall(self.handle)
    end)
    self:stop()
end

-- The floor under a point, and how far one can go to it without crossing a wall.
local function on_the_floor(from_x, from_z, x, y, z)
    local from = vector("from", from_x, y + 0.5, from_z)
    local to = vector("to", x, y + 0.5, z)
    local free = vector("free")
    Collision.IntersectRayBg(free, COLL_KIND_ENEMY, from, to)
    local over = vector("from", free:getx(), free:gety(), free:getz())
    local under = vector("to", free:getx(), free:gety() - 25, free:getz())
    local floor = vector("floor")
    Collision.IntersectRayBg(floor, COLL_KIND_ENEMY, over, under)
    return floor
end

local function put(me, x, y, z)
    mark(me)   -- (A guest's is where the host's row says: in the one that brings this.)
    local center_x, center_y, center_z = me:player_position()
    local floor = on_the_floor(center_x, center_z, x, y or center_y, z)
    Entity.SetLocalPos(me.handle, floor)
    Entity.SetOldLocalPos(me.handle, floor)
    me:face_player()
end

-- me:appear_at(0, 0): in that point of the map. me:appear_beside_player{distance = 3,
-- angle = 90}: 0 is in front of the player, 180 behind.
function Me:appear_at(x, z)
    local _, y = self:position()
    put(self, x, y, z)
    self:appear()
end

function Me:appear_beside_player(given)
    local o = options(given, {distance = 2, angle = 0, seconds = 0.15}, "me:appear_beside_player")
    if has_target(self.body) then
        local x, y, z = self:player_position()
        local facing = vector("facing")
        Entity.GetRot(facing, self.body.targetHandle)
        local turn = facing:gety() + o.angle * PI / 180
        put(self, x + Math.Sin(turn) * o.distance, y, z + Math.Cos(turn) * o.distance)
    end
    self:appear(o.seconds)
end

function Me:appear_behind_player(distance)
    self:appear_beside_player{distance = distance or 1.5, angle = 180}
end
