-- Attacks. How much each hurts and what it does to the player is a number of the boss's
-- own list (its .epd file): attack = 3. Animations that strike have theirs already.

local SHOT = {effect = NOTHING, look = NOTHING, file = NOTHING, hit = NOTHING, hit_look = NOTHING, attack = 1, speed = 12, homing = 0,
    size = 0.5, height = 1, angle = 0, tilt = 0, forward = 0, seconds = 4, reach = 60, delay = 0,
    walls = true, reflect = true}
local shot_being_made

-- me:shoot("light_ball") or me:shoot{effect = "B015_OBO_00_0", attack = 3, speed = 10,
-- homing = 2, angle = 30}: angle, to one side; homing, the degrees it turns to the player
-- in a frame; delay, the seconds it waits before it goes. With effects of your own: look =
-- "dark_flame", and hit_look = "burst" where it strikes.
function Me:shoot(kind, given)
    if type(kind) == "table" then
        kind, given = nil, kind
    end
    local known = kind and self.boss.shots[kind]
    if kind and not known then
        error('there is no shot "' .. tostring(kind) .. '" in boss.shots', 2)
    end
    local all = {}
    for name, value in pairs(known or {}) do
        all[name] = value
    end
    for name, value in pairs(given or {}) do
        all[name] = value
    end
    local o = options(all, SHOT, "me:shoot")
    if not o.effect and not o.look then
        error("me:shoot needs an effect, a look, or the name of one of boss.shots", 2)
    end
    local x, y, z = self:position()
    local facing = vector("facing")
    Entity.GetRot(facing, self.handle)
    local turn = facing:gety() + o.angle * PI / 180
    local at = vector("shot", x + Math.Sin(turn) * o.forward, y + o.height, z + Math.Cos(turn) * o.forward)
    local toward = vector("toward", -o.tilt * PI / 180, turn, 0)
    shot_being_made = {options = o, owner = self.handle, target = self.body.targetHandle,
        file = o.file or self.boss.name, hit = o.hit or not o.hit_look and o.effect,
        look = o.look and new_own(self.boss, o.look), hit_look = o.hit_look and new_own(self.boss, o.hit_look),
        at = {at:getx(), at:gety(), at:getz(), turn}, owned = self.owned}
    local bullet = Bullet.CreateBullet("mirshot", at, toward)
    shot_being_made = nil
    SetBulletAttackParam(bullet, self.handle, o.attack)
    if not o.reflect then
        Bullet.EnableReflect(bullet, 0)
    end
    return bullet
end

local BLAST = {effect = NOTHING, look = NOTHING, file = NOTHING, hit = NOTHING, hit_look = NOTHING, attack = 1,
    size = 3, seconds = 0.5, height = 0, delay = 0, at_player = false}

-- me:blast{effect = "...", attack = 2, size = 3}: around the boss; with at_player = true,
-- where the player is.
function Me:blast(given)
    local all = options(given, BLAST, "me:blast")
    local o = {speed = 0, walls = false, reflect = false}
    for name in pairs(BLAST) do
        o[name] = all[name]
    end
    o.at_player = nil
    if all.at_player and has_target(self.body) then
        local x, _, z = self:player_position()
        local my_x, _, my_z = self:position()
        local facing = vector("facing")
        Entity.GetRot(facing, self.handle)
        o.forward = Math.Sqrt((x - my_x) * (x - my_x) + (z - my_z) * (z - my_z))
        o.angle = (Math.Atan2(x - my_x, z - my_z) - facing:gety()) * 180 / PI
    end
    return self:shoot(o)
end

local Shot = {}
Shot.__index = Shot
function Shot:OnInit(handle)
    local made = shot_being_made
    self.myHandle, self.options, self.target = handle, made.options, made.target
    self.age, self.homing = 0, made.options.homing
    Bullet.SetCollision(handle, COLL_KIND_ENEMY, COLL_SHAPE_SPHERE, made.options.size, 0, handle)
    if made.options.effect then
        Bullet.CreateEffectBullet(handle, made.file, made.options.effect)
    end
    local file = made.hit and made.file or ""
    Bullet.SetHitAttackEffectName(handle, file, made.hit or "")
    Bullet.SetHitBgEffectName(handle, file, made.hit or "")   -- If nobody says, the game closes.
    self.look, self.hit_look, self.at, self.owned = made.look, made.hit_look, made.at, made.owned
    if self.look then
        put(self.look, self.at[1], self.at[2], self.at[3], self.at[4])
    end
    Bullet.SetMaxMoveDist(handle, made.options.reach)
    Entity.EnableGravity(handle, 0)
    if not made.options.walls then
        Entity.EnableBgColl(handle, 0)
        Bullet.EnableNoCheckHitBg(handle, 1)
    end
end
function Shot:OnUpdate()
    local o = self.options
    if self.look or self.hit_look then
        local now = vector("look")
        Entity.GetWorldPos(now, self.myHandle)
        self.at[1], self.at[2], self.at[3] = now:getx(), now:gety(), now:getz()
        if self.look then
            self.look:move(self.at[1], self.at[2], self.at[3])
        end
    end
    self.age = self.age + Entity.GetFrameRate(self.myHandle)
    if self.age >= (o.delay + o.seconds) * FRAMES then
        Bullet.DeleteBullet(self.myHandle)
        return
    end
    if self.age < o.delay * FRAMES or o.speed == 0 then
        return
    end
    if self.homing > 0 and self.target ~= nil and self.target ~= NULL_HANDLE then
        local at = vector("aim")
        Entity.GetWorldPos(at, self.target, 2)
        Entity.TurnTargetDegree(self.myHandle, at, self.homing)
    end
    Entity.CalcVelocity(self.myHandle, vector("flight", 0, 0, o.speed / FRAMES))
end
-- Where it strikes comes the other effect, once: half a second of it if it has no end of its
-- own. With zero the game goes on as it does.
local STRIKE = 0.5
function Shot:OnHitAttack()
    local own = self.hit_look
    if own then
        put(own, self.at[1], self.at[2], self.at[3], self.at[4])
        own.stays, own.frames = true, STRIKE * FRAMES
        self.owned[#self.owned + 1] = own
        self.hit_look = nil
    end
    return 0
end
Shot.OnHitBg = Shot.OnHitAttack
function Shot:OnDestroy()
    if self.look then
        self.look:stop()
    end
end
function Shot:OnReflect()
    self.homing, self.age = 0, 0   -- Struck back, it goes where it is sent.
    return 0
end
EntityFactory:Add("mirshot", function()
    return setmetatable({}, Shot)
end)
