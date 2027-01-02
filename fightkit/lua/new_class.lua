-- A boss with nothing of the game's: its files, and a script that only says its moves.
local function new_class(boss)
    local class = setmetatable({}, {__index = __StateMachine})
    class.__index = class
    local function idle_motion(body, name)
        local me = actor(boss, body)
        if me.standing ~= name and boss.motions[name] then
            me:play(name)
            me.standing = name
        end
    end
    class.states = {
        Appear = {
            OnBeginState = function(body)
                idle_motion(body, "idle")
                Entity.EnableLockonAndShooton(body.myHandle, 0)
            end,
            OnUpdate = function(body)
                if Enemy.IsAllEnemyWaiting() == false then
                    body:GotoState("Idling")
                end
            end,
            OnEndState = function(body)
                Entity.EnableLockonAndShooton(body.myHandle, 1)
            end,
        },
        -- Between moves it turns to the player and, if far, walks up to them.
        Idling = {
            OnBeginState = function(body)
                actor(boss, body).standing = nil
                idle_motion(body, "idle")
            end,
            OnUpdate = function(body)
                body.targetHandle = Enemy.SearchAttackEntity(body.myHandle, SEARCH_TYPE_NEAR)
                local me = actor(boss, body)
                me:face_player(4)
                if boss.walk_speed > 0 and me:distance() > boss.keeps_at then
                    idle_motion(body, "walk")
                    push(me, 0, 0, boss.walk_speed)
                else
                    idle_motion(body, "idle")
                    me:stop()
                end
            end,
            OnEndState = function(body)
                actor(boss, body):stop()
            end,
        },
        Dead = {},
    }
    function class.OnInit(body, handle)
        body.myHandle, body.targetHandle = handle, NULL_HANDLE
        Entity.EnableGravity(handle, 1)
        body:GotoState("Appear")
    end
    function class.OnUpdate(body)
        body:Update()
    end
    function class.OnReturnDamage(body)
        body:GotoState("Idling")
    end
    function class.OnDamageBefore()
        return 0
    end
    function class.OnReflect()
        return 0
    end
    function class.OnDead(body)
        SetupBossDead(body.myHandle)
        body:GotoState("Dead")
        return 1
    end
    return class
end
