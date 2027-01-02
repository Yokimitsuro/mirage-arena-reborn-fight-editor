-- All that he knows is here: his own file, in lua, is empty.

-- His animations. Change the numbers for those of yours.
boss.motions.idle = "010"          -- between moves,
boss.motions.walk = "030"          -- and when he comes nearer
boss.motions.slash = "300"
boss.motions.cast = "310"

boss.health = 2200
boss.rest = 1.2                    -- seconds between his moves
boss.walk_speed = 3                -- metres a second between them,
boss.keeps_at = 4                  -- and how near he comes

boss.phase(100, { Slash = 3, Cross = { weight = 2, farther_than = 5 } })
boss.phase(50, { Slash = 2, Cross = 1, Ambush = 2, starts_with = "Ambush" })

-- A blow in front of him, when his arm gets there. This is how an animation of yours strikes.
local function blow(me, frame, attack)
    me:wait_frame(frame)
    me:shoot{ look = "slash", attack = attack, speed = 0, forward = 1.5, size = 1.5, seconds = 0.2, walls = false }
end

boss.move("Slash", function(me)
    me:walk_to_player{ speed = 6, stop_at = 2, seconds = 2 }
    me:face_player()
    me:play("slash")
    blow(me, 18, 2)
    blow(me, 40, 2)
    me:wait_animation()
end)

-- The same blow, which goes away from him: three of them, each to one side.
boss.move("Cross", function(me)
    me:face_player()
    me:play("cast")
    me:wait_frame(15)
    for i = -1, 1 do
        me:shoot{ look = "slash", attack = 1, speed = 11, angle = 20 * i, size = 0.8 }
    end
    me:wait_animation()
end)

boss.move("Ambush", function(me)
    me:vanish()
    me:wait(0.8)
    me:appear_behind_player()
    me:then_do("Slash")
end)
