-- He keeps what he knows from the game, with two moves of ours among the others.
boss.phase(100, { combo = 2, spinning_slashes = 1, Stars = { weight = 2, farther_than = 4 } })
boss.phase(40, { combo = 1, thundaga = 1, Stars = 2, Nova = 1, starts_with = "Nova" })

-- Three stars, each to one side.
boss.move("Stars", function(me)
    me:face_player()
    me:play("idle")
    for i = -1, 1 do
        me:shoot{ look = "star", hit_look = "burst", attack = 3, speed = 9, homing = 1.5, angle = 25 * i, forward = 1 }
        me:wait(0.25)
    end
    me:wait(0.5)
end)

-- He gathers light, warns with it, and it all goes off where the player was.
boss.move("Nova", function(me)
    me:unstoppable()
    me:play("idle")
    local aura = me:own_effect("aura", { on = "center", size = 2 })
    me:wait(1.5)
    aura:stop()
    me:shake_camera()
    me:blast{ look = "burst", attack = 7, size = 3, at_player = true, delay = 0.3 }
    me:wait(1)
end)
