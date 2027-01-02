-- The scene that presents it. Until the battle starts the boss only waits; meanwhile it does
-- what the "plays" lines of the scene's text say, and boss.entrance. Everybody in the room
-- sees the scene in their own game, so everybody runs this.
local SCENE_FRAMES = 30   -- A second, in the text of a scene.

local function act_in_scene(boss, body)
    if body.mirageScene == "over" then
        return
    end
    local me = actor(boss, body)
    if Enemy.IsAllEnemyWaiting() == false then
        clean(me)
        body.mirageScene = "over"
        return
    end
    if body.mirageScene ~= "on" then
        -- (In a round without a scene the game says from the start that there is one.)
        if Exusia.IsExistenceSchedule() ~= true then
            body.mirageScene = "comes"
            return
        elseif body.mirageScene ~= "comes" then
            return
        end
        body.mirageScene = "on"
        body.targetHandle = Enemy.SearchAttackEntity(body.myHandle, SEARCH_TYPE_NEAR)
        me.target = body.targetHandle
        me.scene_time, me.next_line, me.dice = 0, 1, 13
        me.thread = boss.entering and coroutine.create(boss.entering) or nil
        me:stay_put()
    end
    me.frames = Entity.GetFrameRate(body.myHandle)
    local line = boss.plays[me.next_line]
    if line and me.scene_time * SCENE_FRAMES >= line[1] * FRAMES then
        me.next_line = me.next_line + 1
        me:stay_put(not line[3])
        local ran, problem = pcall(me.play, me, line[2])
        if not ran then
            report(boss, "the scene, frame " .. line[1] .. ": " .. tostring(problem))
        end
        me.posing = ran
    elseif me.posing and Entity.IsMotionEnd(body.myHandle) then
        me.posing = false
        me:stay_put()
        pcall(me.play, me, "idle")   -- If it has one.
    end
    if me.thread then
        local ran, problem = coroutine.resume(me.thread, me)
        if not ran then
            report(boss, "boss.entrance: " .. tostring(problem))
        end
        if coroutine.status(me.thread) == "dead" then
            clean(me)
            me:stay_put()
        end
    end
    me.scene_time = me.scene_time + me.frames
end

-- The effects of his that go on after a move go when he does.
local function mind_effects(boss, class)
    local update, dead, destroyed = class.OnUpdate, class.OnDead, class.OnDestroy
    function class.OnUpdate(body, ...)
        local me = rawget(body, "mirageMe")
        if me and me.owned[1] then
            me.frames = Entity.GetFrameRate(body.myHandle)
            tend(me)
        end
        return update(body, ...)
    end
    local function ended(action)
        return function(body, ...)
            local me = rawget(body, "mirageMe")
            if me then
                tend(me, "all")
            end
            if action then
                return action(body, ...)
            end
        end
    end
    class.OnDead, class.OnDestroy = dead and ended(dead), ended(destroyed)
end

local function take_part(boss, class)
    local update = class.OnUpdate
    if update and (boss.entering or boss.plays[1]) then
        function class.OnUpdate(body, ...)
            act_in_scene(boss, body)
            return update(body, ...)
        end
    end
end
