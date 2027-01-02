"""The songs of a mod: an Ogg Vorbis file of its author's, as the game has its own (.scd)."""
import bisect
import shutil
import struct
import subprocess
import zlib

from gamefiles import Wrong, need

ENDINGS = (".ogg", ".wav", ".mp3", ".flac")     # The last three need ffmpeg, which turns them into the first.
RATES = (44100, 48000)
ADVICE = ("Audacity, which is free, does it: open it there and take File, Export Audio, "
          "Ogg Vorbis, stereo, 44100 Hz")


def number_of(data):
    """The same for the same song, whoever has it."""
    return f"{zlib.crc32(data, len(data) & 0xFFFFFFFF):08x}"


def converted(data, name):
    """A song's file as the game reads it."""
    return written(Song(as_vorbis(data, name), name))


def as_vorbis(data, name):
    """The song in the one format that the game plays. Most come in it; ffmpeg, if it is there, does the rest."""
    try:
        found = Song(data, name)
        if found.channels == 2 and found.rate in RATES:
            return data
        why = f"{name} has {found.channels} channels at {found.rate} Hz, and the game plays two at 44100 or 48000"
    except Wrong as wrong:
        why = str(wrong)
    program = shutil.which("ffmpeg")
    need(program, f"{why}. {ADVICE}")
    made = subprocess.run([program, "-hide_banner", "-loglevel", "error", "-i", "pipe:0", "-vn", "-ac", "2", "-ar", "44100",
                           "-c:a", "libvorbis", "-q:a", "6", "-f", "ogg", "pipe:1"], input=data, capture_output=True,
                          creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    need(made.returncode == 0 and made.stdout, f"{name} is not a song that ffmpeg can read")
    return made.stdout


# ---- Ogg Vorbis: what a song is made of

OGG_MARK, VORBIS_MARK = b"OggS", b"vorbis"
OGG_PAGE = struct.Struct("<4sBBqIIIB")          # mark, version, what it is, samples at its end, stream, page, sum, pieces
FIRST_PAGE, LAST_PAGE = 2, 4
IDENTIFIES, COMMENTS, SETS_UP = b"\x01", b"\x03", b"\x05"   # How its three first packets start.
IDENTITY = struct.Struct("<IBI12xB")            # version, channels, samples a second, sizes of its two blocks
MODE_BITS, MOST_MODES = 41, 64


def packets_of(data, name):
    """The packets of the first stream of Vorbis that there is, and how many samples it lasts."""
    at, stream, packets, rest, samples = 0, None, [], b"", 0
    while at + OGG_PAGE.size <= len(data) and data[at:at + 4] == OGG_MARK:
        _, _, _, decoded, page_stream, _, _, pieces = OGG_PAGE.unpack_from(data, at)
        sizes, at = data[at + OGG_PAGE.size:at + OGG_PAGE.size + pieces], at + OGG_PAGE.size + pieces
        if stream is None and data[at:at + 7] == IDENTIFIES + VORBIS_MARK:
            stream = page_stream
        for size in sizes:
            if page_stream == stream:
                rest += data[at:at + size]
                if size < 255:
                    packets.append(rest)
                    rest = b""
            at += size
        if page_stream == stream:
            samples = max(samples, decoded)
    need(len(packets) > 3, f"{name} is not an Ogg Vorbis file, which is what the game plays")
    return packets, samples


class Song:
    """Its packets, where each one ends, and where it goes back to when it is over."""

    def __init__(self, data, name):
        self.packets, self.samples = packets_of(data, name)
        self.identity, self.comments, self.setup = self.packets[:3]
        need(self.comments[:7] == COMMENTS + VORBIS_MARK and self.setup[:7] == SETS_UP + VORBIS_MARK,
             f"{name} is a song that is not whole")
        _, self.channels, self.rate, sizes = IDENTITY.unpack_from(self.identity, 7)
        self.blocks = (1 << (sizes & 15), 1 << (sizes >> 4))
        self.ends = self.find_ends(self.long_ones(name))
        self.loop, self.end = self.find_loop(name)

    def long_ones(self, name):
        """Which of its ways to write a packet are of the long block. They are at the very end of the setup, and
        what comes before is long to read: they are told from there, by their zeros."""
        bits = int.from_bytes(self.setup, "little")
        last, found = bits.bit_length() - 1, None          # The last bit is always 1.
        for count in range(1, MOST_MODES + 1):
            first = last - MODE_BITS * count
            if first < 6 or bits >> first + 1 & 0xFFFFFFFF or bits >> first + 33 & 0xFF > 63:
                break
            if (bits >> first - 6 & 63) + 1 == count:
                found = [bits >> last - MODE_BITS * (count - i) & 1 for i in range(count)]
        need(found, f"{name} is a song that is not whole")
        return found

    def find_ends(self, long_ones):
        """How many samples there are at the end of each packet of sound."""
        ends, total, before = [], 0, 0
        mask = (1 << (len(long_ones) - 1).bit_length()) - 1
        for packet in self.packets[3:]:
            block = self.blocks[long_ones[min(packet[0] >> 1 & mask, len(long_ones) - 1)]] if packet else before
            total += (before + block) // 4 if before else 0
            ends.append(total)
            before = block
        return ends

    def find_loop(self, name):
        """LOOPSTART and LOOPLENGTH (or LOOPEND), in samples, as many programs write them. Without them, all of it."""
        said, at = {}, 7
        try:
            at += 4 + struct.unpack_from("<I", self.comments, at)[0]
            count, at = struct.unpack_from("<I", self.comments, at)[0], at + 4
            for _ in range(count):
                size, = struct.unpack_from("<I", self.comments, at)
                word, _, value = self.comments[at + 4:at + 4 + size].decode("utf-8", "replace").partition("=")
                said[word.upper()], at = value.strip(), at + 4 + size
        except struct.error:
            pass
        whole = min(self.samples or self.ends[-1], self.ends[-1])
        numbers = {word: int(value) for word, value in said.items() if word.startswith("LOOP") and value.isdigit()}
        start = numbers.get("LOOPSTART", 0)
        end = start + numbers["LOOPLENGTH"] if "LOOPLENGTH" in numbers else numbers.get("LOOPEND", whole)
        need(start + self.rate <= min(end, whole), f"{name}: it goes back to the sample {start}, and it has {whole}"
             if start else f"{name} is too short: a second at least")
        return start, min(end, whole)


# ---- as the game has them: every packet in a page of its own, in the stream number 0

BACKWARDS = bytes(int(f"{byte:08b}"[::-1], 2) for byte in range(256))
MAKER = b"FightKit"


def page(number, packets, decoded, what=0):
    """A page of Ogg. Its sum is the one of zlib with every bit the other way round."""
    sizes = b"".join(b"\xFF" * (len(packet) // 255) + bytes([len(packet) % 255]) for packet in packets)
    head = OGG_PAGE.pack(OGG_MARK, 0, what, decoded, 0, number, 0, len(sizes))
    whole = head + sizes + b"".join(packets)
    total = zlib.crc32(whole.translate(BACKWARDS), 0xFFFFFFFF) ^ 0xFFFFFFFF
    return whole[:22] + int(f"{total:032b}"[::-1], 2).to_bytes(4, "little") + whole[26:]


SEEK_SECONDS = 0.1
SEEKS = struct.Struct("<4B2If4I")      # 2, its size, no key, 0; 0, 0; seconds, bytes of the table and of the headers, the loop's
STREAM = struct.Struct("<8I")          # bytes, channels, rate, what it is, where the loop starts and ends, bytes of the seeks, 0
VORBIS = 6


def written(song):
    """The song, which goes back to its loop for good."""
    comments = COMMENTS + VORBIS_MARK + struct.pack("<I", len(MAKER)) + MAKER + struct.pack("<I", 0) + b"\x01"
    headers = page(0, [song.identity], 0, FIRST_PAGE) + page(1, [comments, song.setup], 0)
    last = bisect.bisect_left(song.ends, song.end)
    # The decoder starts again with a packet that says nothing by itself: the sound goes on after its end.
    first = max(bisect.bisect_right(song.ends, song.loop) - 1, 0)
    pages, starts, at = [], [], 0
    for i, packet in enumerate(song.packets[3:4 + last]):
        made = page(i + 2, [packet], min(song.ends[i], song.end), LAST_PAGE if i == last else 0)
        pages.append(made)
        starts.append(at)
        at += len(made)
    step, ends = SEEK_SECONDS * song.rate, song.ends[:last + 1]
    seeks = [0] + [starts[min(bisect.bisect_right(ends, int(i * step)), last)]
                   for i in range(1, int(-(-song.end // step)))]
    seconds = SEEKS.pack(2, SEEKS.size, 0, 0, 0, 0, SEEK_SECONDS, 4 * len(seeks), len(headers),
                         bisect.bisect_right(seeks, starts[first]) - 1, 0)
    seconds += struct.pack(f"<{len(seeks)}I", *seeks) + headers
    body = STREAM.pack(at, song.channels, song.rate, VORBIS, starts[first], at, len(seconds), 0) + seconds + b"".join(pages)
    before = song.ends[first] * 1000 // song.rate
    made = head(before, song.end * 1000 // song.rate - before) + body
    made += bytes(-len(made) % 16)
    return made[:FILE_SIZE] + struct.pack("<I", len(made)) + made[FILE_SIZE + 4:]


# ---- what goes before the sound: one of everything, which the game's songs share

FILE_SIZE, STREAM_AT = 0x10, 0x1A0
LOUD = 0.72                             # As most of the game's.
HEAD = bytes.fromhex(
    # The file, and where each table is.
    "5345444253534346 03000000 0004 3000" + "00" * 32 +
    "0100 0100 0100 0f27 60000000 70000000 80000000 00000000 90000000 00000000"
    # The sound, what it does, its stream and where it is heard from.
    "10010000" + "00" * 12 + "30010000" + "00" * 12 + "a0010000" + "00" * 12 + "90000000" + "00" * 12 +
    "80000301 04000000 0000000000000000" + "0000803f" * 4 + "00" * 12 + "0000803f"
    "00000000 0000f041 00002041 00000000" + "0000803f" * 4 + "00" * 32 + "00000000 d007d007 0000000000000000"
    # The sound: one of music, for good.
    "01018001 a1000000") + struct.pack("<f", LOUD) + bytes(20)
STEPS = bytes.fromhex(
    "2f000b00050000000000 1d0003000000 1d0002000000 1d0001000000 01000000803f00000000 02000000803f00000000"
    "06000000000000000000 21000000000000000000 3f000000 06000000")


def head(before, looped):
    """before, looped: how long it is up to the loop, and the loop, in thousandths. Without anything before, no step
    for it, as in the game's that go back to their start."""
    steps = STEPS + struct.pack("<H", 7) + (struct.pack("<HI", 3, before) if before else b"")
    steps += struct.pack("<H8xHIH", 0xD, 3, looped, 0xE)
    return (HEAD + steps).ljust(STREAM_AT, b"\0")
