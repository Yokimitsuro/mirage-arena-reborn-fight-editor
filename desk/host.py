"""The program for Windows (windows/), when it is who runs the editor. They talk by lines of JSON,
through what it reads and writes: windows/src/desk.rs is its side."""
import json
import queue
import sys
import threading


class Host:
    def __init__(self, hears=None, says=None):
        # (sys.stdout is another one while FightKit works: see project.told.)
        self.hears, self.says = hears or sys.stdin.buffer, says or sys.stdout.buffer
        self.answers, self.one_at_a_time = queue.Queue(), threading.Lock()

    def tell(self, **what):
        self.says.write(json.dumps(what).encode() + b"\n")
        self.says.flush()

    def ask(self, **what):
        """What it answers, or None if it goes away."""
        with self.one_at_a_time:
            self.tell(**what)
            return self.answers.get()

    def listen(self):
        """Until it goes away."""
        for line in self.hears:
            self.answers.put(json.loads(line))
        self.answers.put(None)
