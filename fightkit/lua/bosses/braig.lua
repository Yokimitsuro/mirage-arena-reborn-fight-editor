Fight.bosses.b30ex00 = {      -- Braig
    waits_in = "Appear",
    attacks = {
        round_shots = "RoundShoot", dash_shots = "DashShoot", charged_shot = "ChargeShoot",
        upside_down_shots = "InvertedShoot", warp_shots = "WarpShoot", ultima = "ArutemaShoot",
    },
    answers = {escape = "Escape"},
    quiet = {"Idling", "WaitIdling"},
    voices = 109,
    ready = empties_its_list,
    more_health = true,
    places = function(self, home)
        self.CenterVecter = home(0, 0, 0)
        self.CenterArutemaVecter = home(0, 4, 0)
        -- His script has put him already in the middle of his own room.
        Entity.SetLocalPos(self.myHandle, self.CenterVecter)
        Entity.SetOldLocalPos(self.myHandle, self.CenterVecter)
    end,
}
