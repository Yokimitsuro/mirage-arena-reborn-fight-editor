"""The scenes with which the game's story presents its bosses, for a fight that has none of its own for them.
Made by Tools/Build/StoryArena/story_scenes.py from the game's."""

SCENES = {
    "b40ex00": """\
# How the story presents Master Xehanort.
scene 244
  0 camera boss 0.23 0.38 2.19 sees -0.08 0.22 -0.13 angle 20.4 tilt -6.7
  1 plays 011
 19 moves 0.23 0.49 2.19 sees -0.08 0.37 -0.13
 66 moves 0.23 1.2 2.19 sees -0.08 1.35 -0.13
 82 moves 0.23 1.35 2.19 sees -0.08 1.56 -0.13
 90 moves 0.23 1.38 2.19 sees -0.08 1.59 -0.13
 91 camera player -1.15 1.5 1.07 sees 0.12 1.51 -0.14 angle 21.3 tilt 0
107 moves -1.05 1.39 1.11 sees 0.11 1.53 -0.13
138 moves -0.66 0.94 1.28 sees 0.1 1.6 -0.11
151 moves -0.59 0.87 1.31 sees 0.1 1.61 -0.11
152 camera boss 13.69 0.59 -0.33 sees -2.3 1.31 3.93 angle 21 tilt -5.3
188 moves 13.69 0.59 -0.33 sees -2.27 1.16 4.12
212 moves 13.69 0.59 -0.33 sees -2.3 1.31 3.93
213 camera player -3.38 13.81 4.52 sees 0.15 0.55 1.62 angle 59.7 tilt -2.3
216 moves -3.35 13.78 4.64 sees 0.15 0.55 1.67 angle 58.2
221 moves -3.17 13.54 5.35 sees 0.18 0.51 1.96 angle 50.4
227 moves -2.69 12.65 7.29 sees 0.27 0.41 2.73 angle 36.8
231 moves -2.16 11.29 9.24 sees 0.36 0.33 3.46 angle 29.1
232 moves -2 10.75 9.61 sees 0.37 0.33 3.59 angle 28
234 moves -1.61 9.08 9.5 sees 0.37 0.39 3.5
237 moves -0.79 5.63 7.85 sees 0.25 0.68 2.53
238 moves -0.49 4.4 7.08 sees 0.2 0.81 2.1
240 moves 0.04 2.24 5.61 sees 0.1 1.05 1.26
241 moves 0.24 1.44 5.02 sees 0.06 1.14 0.93
242 moves 0.37 0.91 4.63 sees 0.03 1.2 0.7
243 moves 0.42 0.72 4.48 sees 0.02 1.23 0.62
""",
    "b10ex00": """\
# How the story presents Vanitas.
scene 244
  0 camera player -0.98 0.73 -2.04 sees -0.67 0.85 0.33 angle 45 tilt -6.7
  0 plays 010
 16 moves -1.1 0.79 -2
 47 moves -1.56 1.02 -1.84
 60 moves -1.64 1.06 -1.81
 61 camera boss 1.93 0.78 -1.22 sees -0.36 0.91 1.32 angle 36.8 tilt -6.7
 67 moves 1.9 0.78 -1.24 sees -0.35 0.91 1.32
 77 moves 1.72 0.78 -1.32 sees -0.33 0.9 1.35
108 moves 0.89 0.81 -1.73 sees -0.19 0.87 1.47
121 moves 0.75 0.82 -1.8 sees -0.17 0.86 1.49
122 camera player 0.99 0.61 4.46 sees -0.47 0.93 0.64 angle 45 tilt -6.7
124 moves 0.99 0.62 4.35 sees -0.46 0.93 0.64
126 moves 0.99 0.67 4.04 sees -0.42 0.94 0.62
130 moves 1 0.82 3.06 sees -0.3 0.97 0.57
133 moves 1.01 0.95 2.18 sees -0.19 1 0.53
135 moves 1.02 1.03 1.61 sees -0.11 1.02 0.5
137 moves 1.02 1.11 1.12 sees -0.04 1.03 0.47
141 moves 1.02 1.2 0.53 sees 0.07 1.06 0.42
147 moves 1.02 1.2 0.5 sees 0.15 1.07 0.38
152 moves 1.02 1.2 0.5 sees 0.14 1.06 0.37
162 moves 1.02 1.2 0.5 sees 0.08 1.12 0.39
169 moves 1.02 1.2 0.5 sees 0.1 1.11 0.41
182 moves 1.02 1.2 0.5 sees 0.09 1.09 0.38
183 camera boss -0.42 1.02 1.92 sees 0.1 0.97 -0.98 angle 20.6 tilt -2.3
195 moves -0.42 1.02 1.92 sees 0.03 1.01 -1.02
207 moves -0.42 1.02 1.92 sees 0.02 1.12 -1.08
213 moves -0.42 1.02 1.92 sees 0.08 1.15 -1.09
226 moves -0.42 1.02 1.92 sees -0.01 1.23 -1.04
231 moves -0.42 1.02 1.92 sees 0.02 1.15 -1.02
236 moves -0.42 1.02 1.92 sees 0.06 0.93 -1
239 moves -0.42 1.02 1.92 sees 0.12 1 -1.25
241 moves -0.42 1.02 1.92 sees 0.15 1.11 -1.35
242 moves -0.42 1.02 1.92 sees 0.14 1.15 -1.24
243 moves -0.42 1.02 1.92 sees 0.1 1.16 -0.98
""",
    "b11ex00": """\
# How the story presents Final Vanitas.
scene 264
  0 camera boss -9.76 0.2 7.25 sees 0.19 0.87 0.91 angle 63.5 tilt -6.7
  0 plays 010
  3 moves -9.74 0.2 7.32 sees 0.19 0.87 0.92 angle 63.1
  8 moves -9.6 0.2 7.68 sees 0.2 0.87 0.97 angle 60.6
 19 moves -8.64 0.2 9.5 sees 0.26 0.83 1.21 angle 50.2
 28 moves -6.71 0.2 11.6 sees 0.32 0.79 1.5 angle 41.4
 41 moves -2.63 0.2 13.55 sees 0.39 0.74 1.86 angle 33.8
 52 moves 1.14 0.2 13.9 sees 0.45 0.71 2.13 angle 29.7
 64 moves 4.58 0.57 13.22 sees 0.49 0.68 2.33 angle 27.3
 74 moves 6.22 0.84 12.54 sees 0.51 0.67 2.41 angle 26.4
 80 moves 6.5 0.87 12.4 sees 0.51 0.67 2.43 angle 26.2
 81 camera boss 3.14 1.25 -2.78 sees -0.03 0.87 1.75 angle 25.1 tilt -6.7
 86 moves 3.03 1.27 -2.78 sees -0.03 0.86 1.75
 95 moves 2.33 1.37 -2.8 sees -0.03 0.84 1.75
104 moves 1.21 1.52 -2.81 sees -0.03 0.8 1.75
124 moves -1.61 1.91 -2.86 sees -0.03 0.72 1.75
135 moves -2.59 2.05 -2.87 sees -0.03 0.68 1.75
141 moves -2.76 2.07 -2.88
142 camera boss -1.55 0.23 0.5 sees -0.79 1.26 -0.34 angle 20.7 tilt -6.7
145 moves -1.51 0.22 0.54 sees -0.75 1.25 -0.31
149 moves -1.37 0.22 0.66 sees -0.61 1.25 -0.19
161 moves -0.9 0.2 1.04 sees -0.14 1.22 0.2
178 moves -0.9 0.2 1.05 sees -0.15 1.18 0.14
202 moves -0.9 0.2 1.05 sees -0.14 1.22 0.2
203 camera player 0.77 2.04 1.31 sees -0.12 0.89 0.24 angle 28 tilt -2.3
209 moves 0.76 2 1.32 sees -0.11 0.89 0.24
219 moves 0.71 1.8 1.39
250 moves 0.5 0.85 1.72 sees -0.11 0.89 0.23
263 moves 0.46 0.69 1.77 sees -0.12 0.89 0.24
""",
    "b63ex00": """\
# How the story presents Vanitas-Ventus.
scene 244
  0 camera boss 8.62 0.2 -10.87 sees 0.34 0.86 1.88 angle 37.1 tilt -6.7
  0 plays 010
 16 moves 8.25 0.2 -11.19 sees 0.35 0.86 1.92 angle 36.4
 38 moves 6.69 0.2 -12.27 sees 0.37 0.85 2.04 angle 34.2
 47 moves 5.78 0.67 -12.75 sees 0.38 0.85 2.1 angle 33.4
 67 moves 3.69 1.69 -13.49 sees 0.39 0.84 2.16 angle 32.5
 81 moves 2.7 2.15 -13.69 sees 0.4 0.84 2.17 angle 32.4
 90 moves 2.49 2.25 -13.72
 91 camera boss -1.07 1.27 8.46 sees 1.26 1.01 3.1 angle 45 tilt -6.7
 96 moves -0.99 1.28 8.45 sees 1.21 0.99 3.11
104 moves -0.61 1.35 8.42 sees 0.98 0.87 3.16
126 moves 0.91 1.63 8.29 sees 0.06 0.41 3.34
136 moves 1.2 1.68 8.27 sees -0.12 0.32 3.37
137 camera player -1.02 0.41 1.84 sees 0.17 1.25 0.26 angle 20.3 tilt -6.7
150 moves -1.02 0.41 1.84 sees 0.2 1.29 0.26
163 moves -1.02 0.41 1.84 sees 0.17 1.26 0.26
182 moves -1.02 0.41 1.84 sees 0.17 1.25 0.26
183 camera boss 0.48 1.39 2.21 sees -1.51 0.98 0.74 angle 20 tilt -2.3
189 moves 0.45 1.35 2.2 sees -1.45 1 0.7
199 moves 0.3 1.16 2.14 sees -1.19 1.08 0.47
216 moves -0.06 0.7 2 sees -0.55 1.29 -0.08
225 moves -0.21 0.51 1.95 sees -0.29 1.37 -0.3
231 moves -0.26 0.44 1.93 sees -0.21 1.4 -0.37
243 moves -0.26 0.44 1.93 sees -0.2 1.4 -0.38
""",
    "b50ex00": """\
# How the story presents Terra-Xehanort.
scene 243
  0 camera boss 12.76 1.82 5.7 sees -0.65 5.73 2.48 angle 25.9 tilt -6.7
  0 plays 002
 22 moves 12.76 1.87 5.7 sees -0.65 5.17 2.48
 67 moves 12.75 1.97 5.7 sees -0.65 2.48 2.48 angle 26
 89 moves 12.76 1.82 5.7 sees -0.65 1.65 2.48 angle 25.9
 90 camera player -0.81 0.2 1.53 sees 0.05 1.68 -0.15 angle 21.3 tilt 0
 95 moves -0.85 0.2 1.48 sees 0.05 1.68 -0.14
104 moves -1.07 0.2 1.2 sees 0.03 1.66 -0.11
124 moves -1.79 0.2 0.08 sees -0.05 1.57 0.05
137 moves -1.98 0.2 -0.6 sees -0.11 1.49 0.18
141 moves -1.95 0.2 -0.81 sees -0.14 1.47 0.22
149 moves -1.78 0.48 -1.27 sees -0.17 1.42 0.29
164 moves -1.32 1 -2.12 sees -0.23 1.35 0.41
174 moves -1.08 1.22 -2.47 sees -0.25 1.32 0.45
180 moves -1.03 1.27 -2.54 sees -0.26 1.32 0.46
181 camera boss -0.02 1.22 1.11 sees -0.14 1.51 0.11 angle 28 tilt -2.3
""",
    "b51ex00": """\
# How the story presents Terra-Xehanort II.
scene 219
  0 camera player -9.14 2.87 -4.46 sees 2.47 0.54 4.45 angle 20.5 tilt -6.7
  0 plays 002
  8 moves -8.72 2.79 -4.36 sees 2.34 0.58 4.34
 19 moves -7.11 2.51 -3.97 sees 1.83 0.73 3.91
 38 moves -3.19 1.8 -3.02 sees 0.59 1.09 2.88
 38 plays 463
 49 moves -1.34 1.47 -2.57 sees 0 1.26 2.39
 56 moves -0.69 1.36 -2.41 sees -0.2 1.32 2.22
 60 moves -0.58 1.34 -2.39 sees -0.24 1.33 2.2
 61 camera boss -2.32 0.64 -9.61 sees 0.33 0.37 5.46 angle 22.5 tilt -6.7
 70 moves -1.27 0.62 -9.5 sees 0.25 0.37 5.42
 90 moves 4.35 0.53 -8.97 sees -0.22 0.37 5.21
 97 moves 5.64 0.51 -8.84 sees -0.33 0.37 5.16
101 moves 5.87 0.51 -8.82 sees -0.35 0.37 5.15
102 camera player -0.81 1.38 -2.95 sees -0.02 1.46 0 angle 12.7 tilt -6.7
108 moves -0.72 1.38 -2.92
118 moves -0.26 1.38 -2.77
140 moves 1.37 1.38 -2.26
140 plays 464
149 moves 1.94 1.38 -2.08
158 moves 2.28 1.38 -1.97
162 moves 2.32 1.38 -1.96
163 camera player -0.04 0.9 1.07 sees 0.26 1.58 -0.15 angle 21.3 tilt -17.3
165 moves -0.06 0.84 1.22 sees 0.27 1.55 -0.16
167 moves -0.11 0.69 1.6 sees 0.28 1.49 -0.18
170 moves -0.23 0.35 2.42 sees 0.32 1.37 -0.22
171 moves -0.27 0.23 2.72 sees 0.33 1.32 -0.23
174 moves -0.39 0.2 3.54 sees 0.37 1.19 -0.28
177 moves -0.46 0.2 4.03 sees 0.39 1.12 -0.3
181 moves -0.46 0.2 4.06 sees 0.39 1.11 -0.31
182 camera boss -0.2 0.5 2.26 sees 0 0.28 0.01 angle 21.3 tilt -7.3
182 plays 002
185 moves -0.2 0.46 2.26 sees 0 0.23 0.01
192 moves -0.2 0.52 2.25 sees 0 0.3 0.01
195 moves -0.19 0.7 2.15 sees 0 0.61 0.01
200 moves -0.18 1.13 1.88 sees 0 1.32 0.01
202 moves -0.18 1.2 1.8 sees 0 1.46 0.01
207 moves -0.18 1.2 1.8
208 camera player 1.37 0.82 -2.41 sees 0.59 0.98 0.14 angle 21.3 tilt -5.4
208 plays 002
209 moves 1.41 0.82 -2.53
210 moves 1.52 0.81 -2.84 sees 0.59 0.99 0.14
211 moves 1.67 0.8 -3.3 sees 0.59 1.01 0.14
215 moves 2.46 0.74 -5.64 sees 0.59 1.09 0.14
217 moves 2.73 0.73 -6.42 sees 0.59 1.12 0.13
218 moves 2.76 0.72 -6.53 sees 0.59 1.13 0.13
""",
    "b52ex00": """\
# How the story presents Terra-Xehanort III.
scene 442
  0 camera boss 0.76 1.36 1.49 sees -0.17 -0.57 0.11 angle 20.5 tilt -6.7
  0 plays 002
 10 moves 0.8 1.37 1.44 sees -0.17 -0.56 0.11
 27 moves 1.01 1.43 1.16 sees -0.17 -0.47 0.11
 55 moves 1.45 1.63 0.4 sees -0.16 -0.19 0.11
 81 moves 1.59 1.86 -0.29 sees -0.15 0.15 0.11
137 moves 0.44 2.34 -1.17 sees -0.12 0.84 0.11
141 plays 414
157 moves 0.06 2.43 -1.34 sees -0.12 0.97 0.1
170 moves -0.03 2.45 -1.37 sees -0.12 0.99 0.1
171 camera boss -1.52 1.62 2.12 sees -0.14 0.82 0.07 angle 22.5 tilt -6.7
177 moves -1.48 1.61 2.2 sees -0.16 0.81 0.07
185 moves -1.42 1.55 2.33 sees -0.13 0.78 0.07
188 moves -1.42 1.52 2.33 sees -0.14 0.96 0.07
194 moves -1.42 1.45 2.33 sees -0.14 1.53 0.07
204 moves -1.42 1.3 2.33 sees -0.14 2.74 0.07
214 moves -1.42 1.15 2.33 sees -0.14 4.05 0.07
229 moves -1.42 0.96 2.33 sees -0.14 5.64 0.07
237 moves -1.42 0.9 2.33 sees -0.14 5.81 0.07
248 moves -1.38 0.84 2.34 sees -0.14 5.14 0.07
259 moves -1.17 0.46 2.41 sees -0.14 3.85 0.07
265 moves -1.02 0.2 2.46 sees -0.14 3.39 0.07
267 moves -0.97 0.2 2.47 sees -0.12 3.25 0.04
271 moves -0.89 0.2 2.5 sees -0.05 3.22 -0.17
278 moves -0.82 0.2 2.52 sees 0.08 3.42 -0.53
296 moves -0.82 0.2 2.52 sees 0.08 3.43 -0.53
297 moves -0.95 0.2 2.99 sees 0.13 3.4 -0.5 angle 22.3
298 moves -1.3 0.2 4.26 sees 0.29 3.33 -0.42 angle 21.8
299 moves -1.82 0.2 6.13 sees 0.52 3.22 -0.3 angle 21
301 moves -3.13 0.59 10.87 sees 1.12 2.94 0.02 angle 19
302 moves -3.81 0.81 13.34 sees 1.45 2.79 0.19 angle 18
303 moves -3.83 1.01 13.47 sees 1.52 2.42 0.31 angle 19.8
306 moves -3.81 1.23 13.47 sees 1.69 1.94 0.49 angle 22.1
308 moves -3.81 1.23 13.47 sees 1.86 1.89 0.56
319 moves -3.81 1.23 13.47 sees 1.69 1.94 0.49
320 camera player -0.02 1.96 2.78 sees 0 1.54 0 angle 12.7 tilt -6.7
324 plays 010
327 moves 0.01 1.87 2.83 sees 0 1.55 0
338 moves 0.15 1.45 3.05
353 moves 0.43 0.6 3.5 sees 0.01 1.56 0.01
358 moves 0.52 0.31 3.65
360 moves 0.55 0.2 3.7
371 moves 0.71 0.2 3.95 sees 0.01 1.57 0.01
380 moves 0.76 0.2 4.02
381 camera boss -2.14 0.2 3.04 sees -0.24 2.06 -0.19 angle 21.3 tilt -17.3
384 moves -2.13 0.2 3.05
393 moves -1.97 0.24 3.29 sees -0.2 2.05 -0.18
402 moves -1.68 0.41 3.73 sees -0.13 2.03 -0.17
424 moves -0.82 0.9 5.01 sees 0.08 1.99 -0.15
435 moves -0.54 1.06 5.42 sees 0.15 1.97 -0.15
441 moves -0.49 1.08 5.49 sees 0.16 1.97 -0.15
""",
    "b30ex00": """\
# How the story presents Braig.
scene 149
  0 camera boss -1.05 2.69 13.86 sees 0.44 1.02 3.23 angle 38.6 tilt -6.7
  0 plays 010
  6 moves -0.89 2.71 13.87 sees 0.44 1.03 3.24 angle 38.5
 16 moves -0.05 2.78 13.89 sees 0.44 1.1 3.25 angle 38.2
 31 moves 1.98 2.93 13.72 sees 0.43 1.27 3.25 angle 38
 46 moves 3.88 3.03 13.3 sees 0.42 1.43 3.18 angle 38.5
 55 moves 4.52 3.06 13.09 sees 0.41 1.48 3.14 angle 38.8
 60 moves 4.62 3.06 13.05 sees 0.41 1.49 3.13 angle 38.9
 61 camera boss 2.52 1.13 -3.86 sees 0.23 1.3 1.06 angle 21.9 tilt -6.7
 61 plays 060
 66 moves 2.22 1.1 -3.91 sees 0.18 1.3 1.06
 78 plays 061
 79 moves 0.11 0.86 -4.24 sees -0.13 1.3 1.07
 83 moves -0.34 0.81 -4.31 sees -0.2 1.3 1.08
 86 moves -0.46 0.8 -4.33 sees -0.22 1.3 1.08
 87 camera boss 0.31 0.3 2.32 sees -0.03 0.72 -0.09 angle 24.4 tilt -6.7
 87 plays 063
 92 moves 0.29 0.38 2.34 sees -0.05 0.8 -0.07
102 moves 0.19 0.73 2.41 sees -0.15 1.16 0
106 moves 0.17 0.79 2.43 sees -0.16 1.21 0.01
108 moves 0.16 0.84 2.37 sees -0.17 1.25 0.02
111 moves 0.12 1.04 2.14 sees -0.17 1.41 0.05
113 plays 010
116 moves 0.06 1.36 1.78 sees -0.18 1.66 0.09
127 moves 0.06 1.37 1.77 sees -0.17 1.69 0.09
128 camera player -0.83 2.46 2.67 sees 0.06 1.35 -0.09 angle 20.3 tilt -2.3
130 moves -0.82 2.42 2.64 sees 0.06 1.35 -0.08
133 moves -0.79 2.22 2.49 sees 0.06 1.37 -0.08
144 moves -0.6 1.11 1.67 sees 0.05 1.48 -0.05
148 moves -0.57 0.95 1.56 sees 0.05 1.49 -0.04
""",
    "b02ex00": """\
# How the story presents Dark Hide.
scene 244
  0 camera player 0.35 1.04 -0.55 sees -0.09 1.71 0.7 angle 45 tilt -6.7
  1 plays 010
  4 moves 0.33 1.03 -0.59 sees -0.1 1.7 0.69
 13 moves 0.14 0.97 -0.89 sees -0.21 1.64 0.63
 23 moves -0.22 0.84 -1.48 sees -0.43 1.52 0.52
 41 moves -0.97 0.58 -2.71 sees -0.89 1.27 0.28
 53 moves -1.32 0.46 -3.27 sees -1.1 1.16 0.17
 60 moves -1.39 0.44 -3.38 sees -1.14 1.14 0.14
 61 camera boss 0.73 0.2 13.91 sees 0.13 1.24 6.65 angle 16.1 tilt -6.7
 74 moves 0.85 0.2 13.91
105 moves 1.57 0.2 13.85 sees 0.13 1.24 6.67 angle 16
121 moves 1.75 0.2 13.83
122 camera player 0.61 0.69 -1.59 sees -0.07 1.39 0.19 angle 23.8 tilt -2.3
126 moves 0.62 0.7 -1.56
135 moves 0.7 0.75 -1.33 sees -0.07 1.42 0.18
149 moves 0.95 0.91 -0.69 sees -0.07 1.47 0.16
166 moves 1.28 1.11 0.16 sees -0.08 1.44 0.13
176 moves 1.4 1.19 0.48 sees -0.09 1.42 0.12
182 moves 1.42 1.2 0.54 sees -0.09 1.42 0.11
183 camera player -0.13 1.39 0.58 sees 0.01 1.47 0.08 angle 45 tilt -6.7
194 moves -0.23 1.39 0.5
213 moves -0.5 1.39 0.19 sees 0 1.47 0.06
234 moves -0.46 1.38 -0.26 sees -0.02 1.47 0.03
243 moves -0.44 1.38 -0.35
""",
    "b01he00": """\
# How the story presents Hades.
scene 156
  0 camera boss -0.9 0.41 10.08 sees -0.16 1.55 3.62 angle 33.9 tilt -6.7
  0 plays 302
 34 moves -0.92 0.45 10.03 sees -0.17 1.61 3.62
 48 moves -1.31 1.12 9.33 sees -0.42 2.51 3.53
 52 moves -1.49 1.42 9.01 sees -0.52 2.92 3.49
 53 camera boss -0.41 2.34 1.96 sees -0.06 2.2 0.1 angle 25 tilt -1.9
 96 plays 303
114 camera boss -1.92 1.61 -3.05 sees 1.71 1.95 5.94 angle 28 tilt -2.3
144 moves -1.92 1.86 -3.05
145 camera player 0.34 0.89 3.51 sees -0.23 1.16 -0.33 angle 28 tilt -2.3
145 plays 010
146 moves 0.34 0.9 3.45 sees -0.23 1.17 -0.33
148 moves 0.29 0.98 3 sees -0.2 1.24 -0.32
153 moves 0.1 1.26 1.38 sees -0.1 1.48 -0.29
155 moves 0.07 1.3 1.14 sees -0.08 1.51 -0.29
""",
    "b30he00": """\
# How the story presents Dark Zack.
scene 213
  0 camera boss 7.7 4.84 -2.45 sees -0.65 1.31 3.51 angle 33.9 tilt -6.7
  0 plays 010
  6 moves 7.57 4.77 -2.54
 16 moves 6.88 4.42 -3.02
 46 moves 3.7 2.81 -5.23
 55 moves 3.19 2.55 -5.58
 59 moves 3.13 2.52 -5.62
 60 camera boss -1.63 1.16 9.73 sees 0.43 1.21 3.94 angle 28.1 tilt -6.7
 66 moves -1.54 1.16 9.71 sees 0.4 1.21 3.94
 77 moves -1.02 1.16 9.56 sees 0.22 1.21 4
107 moves 1.09 1.17 8.95 sees -0.5 1.21 4.21
116 moves 1.43 1.17 8.85 sees -0.61 1.21 4.24
120 moves 1.47 1.17 8.84 sees -0.63 1.21 4.25
121 camera boss -0.09 1.22 1.45 sees -0.24 1.35 0.01 angle 43.4 tilt -1.9
138 moves -0.09 1.22 1.45 sees -0.22 1.38 0.01
155 moves -0.09 1.22 1.45 sees -0.06 1.32 0.01
169 moves -0.09 1.22 1.45 sees -0.2 1.32 0.01
181 moves -0.09 1.22 1.45 sees -0.24 1.35 0.01
182 camera player -0.95 0.48 9.01 sees 0.33 0.48 0.45 angle 28 tilt -2.3
186 moves -0.9 0.52 8.62 sees 0.32 0.53 0.41
192 moves -0.72 0.7 6.96 sees 0.25 0.75 0.26
202 moves -0.31 1.1 3.17 sees 0.1 1.24 -0.11
206 moves -0.17 1.22 1.95 sees 0.05 1.41 -0.22
210 moves -0.09 1.3 1.23 sees 0.02 1.5 -0.29
212 moves -0.08 1.31 1.13 sees 0.02 1.51 -0.3
""",
    "b40he00": """\
# How the story presents Zack.
scene 213
  0 camera boss 7.7 4.84 -2.45 sees -0.65 1.31 3.51 angle 33.9 tilt -6.7
  0 plays 010
  6 moves 7.57 4.77 -2.54
 16 moves 6.88 4.42 -3.02
 46 moves 3.7 2.81 -5.23
 55 moves 3.19 2.55 -5.58
 59 moves 3.13 2.52 -5.62
 60 camera boss -1.63 1.16 9.73 sees 0.43 1.21 3.94 angle 28.1 tilt -6.7
 66 moves -1.54 1.16 9.71 sees 0.4 1.21 3.94
 77 moves -1.02 1.16 9.56 sees 0.22 1.21 4
107 moves 1.09 1.17 8.95 sees -0.5 1.21 4.21
116 moves 1.43 1.17 8.85 sees -0.61 1.21 4.24
120 moves 1.47 1.17 8.84 sees -0.63 1.21 4.25
121 camera boss -0.09 1.22 1.45 sees -0.24 1.35 0.01 angle 43.4 tilt -1.9
121 plays 310
138 moves -0.09 1.22 1.45 sees -0.22 1.38 0.01
155 moves -0.09 1.22 1.45 sees -0.06 1.32 0.01
169 moves -0.09 1.22 1.45 sees -0.2 1.32 0.01
176 plays 010
181 moves -0.09 1.22 1.45 sees -0.24 1.35 0.01
182 camera player -0.95 0.48 9.01 sees 0.33 0.48 0.45 angle 28 tilt -2.3
186 moves -0.9 0.52 8.62 sees 0.32 0.53 0.41
192 moves -0.72 0.7 6.96 sees 0.25 0.75 0.26
202 moves -0.31 1.1 3.17 sees 0.1 1.24 -0.11
206 moves -0.17 1.22 1.95 sees 0.05 1.41 -0.22
210 moves -0.09 1.3 1.23 sees 0.02 1.5 -0.29
212 moves -0.08 1.31 1.13 sees 0.02 1.51 -0.3
""",
    "b01sb00": """\
# How the story presents Maleficent.
scene 244
  0 camera player -0.74 0.26 -1.35 sees -0.61 1.02 0.11 angle 45 tilt -6.7
 16 moves -0.8 0.26 -1.34
 48 moves -1.06 0.28 -1.3
 60 moves -1.09 0.28 -1.29
 61 camera boss -4.13 3.51 -3.29 sees -1.06 1.61 0.93 angle 45 tilt -6.7
 74 moves -4.28 3.55 -3.12 sees -1.12 1.64 1.01
105 moves -5.19 3.77 -2.1 sees -1.47 1.8 1.5
121 moves -5.41 3.83 -1.85 sees -1.56 1.84 1.62
122 camera player 0.99 0.54 4.46 sees -0.47 0.86 0.64 angle 45 tilt -6.7
124 moves 0.99 0.56 4.35 sees -0.46 0.86 0.64
126 moves 0.99 0.6 4.04 sees -0.42 0.87 0.62
130 moves 1 0.75 3.06 sees -0.3 0.9 0.57
133 moves 1.01 0.88 2.18 sees -0.19 0.93 0.53
135 moves 1.02 0.96 1.61 sees -0.11 0.95 0.5
137 moves 1.02 1.04 1.12 sees -0.04 0.96 0.47
141 moves 1.02 1.13 0.53 sees 0.07 0.99 0.42
147 moves 1.02 1.13 0.5 sees 0.15 1 0.38
152 moves 1.02 1.13 0.5 sees 0.14 0.99 0.37
162 moves 1.02 1.13 0.5 sees 0.08 1.05 0.39
169 moves 1.02 1.13 0.5 sees 0.1 1.04 0.41
182 moves 1.02 1.13 0.5 sees 0.09 1.02 0.38
183 camera boss -4 0.2 9.89 sees 0.03 1.79 0.1 angle 13.9 tilt -2.3
186 moves -3.92 0.2 9.7 sees 0.02 1.79 0.1
190 moves -3.62 0.2 8.94 sees 0 1.79 0.09
198 moves -2.6 0.2 6.43 sees 0 1.8 0.08
202 moves -2.05 0.2 5.08 sees 0.01 1.8 0.08
205 moves -1.69 0.2 4.19
207 moves -1.49 0.2 3.69 sees 0.02 1.8 0.07
212 moves -1.2 0.2 3 sees 0.01 1.79 0.08
243 moves -1.2 0.2 2.97 sees 0 1.83 0.1
""",
    "b01pp00": """\
# How the story presents Captain Hook.
scene 244
  0 camera player -0.98 0.73 -2.04 sees -0.67 0.57 0.33 angle 45 tilt -6.7
 16 moves -1.1 0.79 -2
 47 moves -1.56 1.02 -1.84
 60 moves -1.64 1.06 -1.81
 61 camera boss -4.13 3.51 -3.29 sees -1.06 1.61 0.93 angle 45 tilt -6.7
 74 moves -4.28 3.55 -3.12 sees -1.12 1.64 1.01
105 moves -5.19 3.77 -2.1 sees -1.47 1.8 1.5
121 moves -5.41 3.83 -1.85 sees -1.56 1.84 1.62
122 camera player 0.99 0.54 4.46 sees -0.47 0.86 0.64 angle 45 tilt -6.7
124 moves 0.99 0.56 4.35 sees -0.46 0.86 0.64
126 moves 0.99 0.6 4.04 sees -0.42 0.87 0.62
130 moves 1 0.75 3.06 sees -0.3 0.9 0.57
133 moves 1.01 0.88 2.18 sees -0.19 0.93 0.53
135 moves 1.02 0.96 1.61 sees -0.11 0.95 0.5
137 moves 1.02 1.04 1.12 sees -0.04 0.96 0.47
141 moves 1.02 1.13 0.53 sees 0.07 0.99 0.42
147 moves 1.02 1.13 0.5 sees 0.15 1 0.38
152 moves 1.02 1.13 0.5 sees 0.14 0.99 0.37
162 moves 1.02 1.13 0.5 sees 0.08 1.05 0.39
169 moves 1.02 1.13 0.5 sees 0.1 1.04 0.41
182 moves 1.02 1.13 0.5 sees 0.09 1.02 0.38
183 camera boss -0.39 1.11 3 sees 0.14 1.17 0.1 angle 28 tilt -2.3
190 moves -0.39 1.11 3 sees 0.1 1.16 0.08
195 moves -0.39 1.11 3 sees 0.07 1.21 0.05
205 moves -0.39 1.11 3 sees 0.07 1.3 0
213 moves -0.39 1.11 3 sees 0.11 1.43 -0.02
227 moves -0.39 1.11 3 sees 0.02 1.51 0.04
231 moves -0.39 1.11 3 sees 0.06 1.39 0.06
236 moves -0.39 1.11 3 sees 0.1 1.01 0.08
239 moves -0.39 1.11 3 sees 0.16 1.16 -0.18
241 moves -0.39 1.11 3 sees 0.19 1.35 -0.27
242 moves -0.39 1.11 3 sees 0.18 1.41 -0.17
243 moves -0.39 1.11 3 sees 0.14 1.43 0.1
""",
    "b20pp00": """\
# How the story presents Peter Pan.
scene 243
  0 camera player 3.53 0.8 13.55 sees 3.04 0.93 11.71 angle 27.4 tilt -6.7
 40 moves 3.66 0.81 13.51 sees 3.01 0.94 11.85 angle 29.1
 53 moves 3.79 0.81 13.48 sees 3.02 0.94 11.81 angle 28.4
 59 moves 3.87 0.8 13.45 sees 3.04 0.93 11.75 angle 27.5
 60 camera boss -0.93 0.81 13.4 sees -0.73 1.61 -4.94 angle 45 tilt -6.7
120 moves -2.05 0.81 13.35
121 camera player 0.99 0.95 4.46 sees -0.47 1.28 0.64 angle 45 tilt -6.7
123 moves 0.99 0.97 4.35 sees -0.46 1.28 0.64
125 moves 0.99 1.02 4.04 sees -0.42 1.29 0.62
129 moves 1 1.16 3.06 sees -0.3 1.32 0.57
132 moves 1.01 1.29 2.18 sees -0.19 1.34 0.53
134 moves 1.02 1.38 1.61 sees -0.11 1.36 0.5
136 moves 1.02 1.45 1.12 sees -0.04 1.38 0.47
140 moves 1.02 1.54 0.53 sees 0.07 1.41 0.42
146 moves 1.02 1.55 0.5 sees 0.15 1.41 0.38
160 moves 1.02 1.55 0.5 sees 0.08 1.46 0.39
168 moves 1.02 1.55 0.5 sees 0.1 1.46 0.41
181 moves 1.02 1.55 0.5 sees 0.09 1.44 0.38
182 camera boss -2.76 0.84 9.3 sees 1.26 1.25 -5.72 angle 28 tilt -2.3
190 moves -2.76 0.84 9.3 sees 1.03 0.89 -5.8
226 moves -2.76 0.84 9.3 sees 0.96 1.23 -5.83
235 moves -2.76 0.84 9.3 sees 1.03 0.73 -5.79
240 moves -2.76 0.84 9.3 sees 1.12 1.07 -6.14
242 moves -2.76 0.84 9.3 sees 1.07 1.16 -5.77
""",
    "b10ls00": """\
# How the story presents Captain Gantu.
scene 162
  0 camera boss 0.99 0.2 13.55 sees -0.79 5.18 -2.09 angle 12.3 tilt -5.9
  0 plays 010
 59 moves 0.18 0.2 13.67 sees -0.09 5.13 -2.11
 60 camera boss 0.06 0.24 -13.98 sees -0.1 0.76 0.38 angle 9.2 tilt -6.7
120 moves 0.85 0.23 -13.95 sees -0.44 0.71 0.36
121 camera player -0.58 0.69 1.6 sees 0.03 1.42 0.04 angle 26.4 tilt -2.3
125 moves -0.69 0.72 1.52 sees 0.03 1.43 0.04
131 moves -1.11 0.87 1.11 sees 0.03 1.47 0.04
137 moves -1.46 1.04 0.36 sees 0.03 1.52 0.04
139 moves -1.5 1.08 0.05 sees 0.03 1.54 0.04
141 moves -1.48 1.11 -0.31 sees 0.03 1.55 0.04
146 moves -1.18 1.17 -0.95 sees 0.03 1.6 0.04
152 moves -0.59 1.22 -1.45 sees 0.03 1.66 0.04
158 moves -0.12 1.23 -1.66 sees 0.03 1.7 0.04
161 moves -0.04 1.24 -1.66 sees 0.03 1.71 0.04
""",
    "b01ls00": """\
# How the story presents Metamorphosis.
scene 244
  0 camera player -0.98 0.42 -2.04 sees -0.67 1.51 0.33 angle 45 tilt -6.7
 13 moves -1.06 0.45 -2.02
 44 moves -1.53 0.68 -1.85
 60 moves -1.64 0.75 -1.81
 61 camera boss -4.13 7.3 -3.29 sees -1.06 4.77 0.93 angle 45 tilt -6.7
 74 moves -4.28 7.34 -3.12 sees -1.12 4.8 1.01
105 moves -5.19 7.57 -2.1 sees -1.47 4.96 1.5
121 moves -5.41 7.63 -1.85 sees -1.56 5.01 1.62
122 camera player 0.99 0.54 4.46 sees -0.47 0.86 0.64 angle 45 tilt -6.7
124 moves 0.99 0.56 4.35 sees -0.46 0.86 0.64
126 moves 0.99 0.6 4.04 sees -0.42 0.87 0.62
130 moves 1 0.75 3.06 sees -0.3 0.9 0.57
133 moves 1.01 0.88 2.18 sees -0.19 0.93 0.53
135 moves 1.02 0.96 1.61 sees -0.11 0.95 0.5
137 moves 1.02 1.04 1.12 sees -0.04 0.96 0.47
141 moves 1.02 1.13 0.53 sees 0.07 0.99 0.42
147 moves 1.02 1.13 0.5 sees 0.15 1 0.38
152 moves 1.02 1.13 0.5 sees 0.14 0.99 0.37
162 moves 1.02 1.13 0.5 sees 0.08 1.05 0.39
169 moves 1.02 1.13 0.5 sees 0.1 1.04 0.41
182 moves 1.02 1.13 0.5 sees 0.09 1.02 0.38
183 camera boss -1.2 1.74 7.85 sees 0.74 5.96 0.1 angle 28 tilt -2.3
205 moves -1.2 1.74 7.85 sees 0.67 6.08 0
226 moves -1.2 1.74 7.85 sees 0.63 6.3 0.03
231 moves -1.2 1.74 7.85 sees 0.66 6.18 0.06
236 moves -1.2 1.74 7.85 sees 0.7 5.8 0.08
241 moves -1.2 1.74 7.85 sees 0.79 6.13 -0.27
243 moves -1.2 1.74 7.85 sees 0.74 6.22 0.1
""",
    "b01sw00": """\
# How the story presents Mad Treant.
scene 244
  0 camera player -0.98 0.2 -2.04 sees -0.67 0.81 0.33 angle 45 tilt -6.7
 17 moves -1.11 0.2 -2
 43 moves -1.52 0.4 -1.85
 60 moves -1.64 0.47 -1.81
 61 camera boss -4.13 0.2 -3.29 sees -0.76 1.23 0.93 angle 45 tilt -6.7
 74 moves -4.28 0.23 -3.12 sees -0.82 1.26 1.01
105 moves -5.19 0.46 -2.1 sees -1.17 1.42 1.5
121 moves -5.41 0.51 -1.85 sees -1.26 1.46 1.62
122 camera player 0.99 0.54 4.46 sees -0.47 0.86 0.64 angle 45 tilt -6.7
124 moves 0.99 0.56 4.35 sees -0.46 0.86 0.64
126 moves 0.99 0.6 4.04 sees -0.42 0.87 0.62
130 moves 1 0.75 3.06 sees -0.3 0.9 0.57
133 moves 1.01 0.88 2.18 sees -0.19 0.93 0.53
135 moves 1.02 0.96 1.61 sees -0.11 0.95 0.5
137 moves 1.02 1.04 1.12 sees -0.04 0.96 0.47
141 moves 1.02 1.13 0.53 sees 0.07 0.99 0.42
147 moves 1.02 1.13 0.5 sees 0.15 1 0.38
152 moves 1.02 1.13 0.5 sees 0.14 0.99 0.37
162 moves 1.02 1.13 0.5 sees 0.08 1.05 0.39
169 moves 1.02 1.13 0.5 sees 0.1 1.04 0.41
182 moves 1.02 1.13 0.5 sees 0.09 1.02 0.38
183 camera boss -1.2 2.12 9.47 sees 0.74 3.92 0.1 angle 28 tilt -2.3
205 moves -1.2 2.12 9.47 sees 0.67 4.04 0
226 moves -1.2 2.12 9.47 sees 0.63 4.26 0.03
231 moves -1.2 2.12 9.47 sees 0.66 4.14 0.06
236 moves -1.2 2.12 9.47 sees 0.7 3.76 0.08
241 moves -1.2 2.12 9.47 sees 0.79 4.1 -0.27
243 moves -1.2 2.12 9.47 sees 0.74 4.18 0.1
""",
    "b01cd00": """\
# How the story presents Symphony Master.
scene 162
  0 camera player -1.69 0.95 13.9 sees 0 1.54 -0.42 angle 25.5 tilt 0
  0 plays 011
  3 moves -1.69 0.95 13.9 sees 0 1.53 -0.43 angle 25.1
  7 moves -1.69 0.94 13.9 sees 0 1.53 -0.46 angle 23.6
 11 moves -1.7 0.92 13.9 sees 0 1.52 -0.51 angle 21.3
 13 moves -1.7 0.91 13.9 sees 0 1.51 -0.54 angle 20
 15 moves -1.59 0.91 12.95 sees 0 1.46 -0.55
 18 moves -1.42 0.9 11.51 sees 0 1.4 -0.55
 28 moves -1.03 0.88 8.23 sees 0 1.24 -0.56
 39 moves -1.02 0.88 8.1
 40 camera player 0.12 0.75 2.69 sees 0.13 1.32 0.09 angle 19.9 tilt 0
 42 moves 0.12 0.77 2.64
 44 moves 0.13 0.79 2.52
 50 moves 0.13 0.87 2.16
 70 moves 0.13 0.87 2.16
 73 moves -0.06 0.89 2.06
 77 moves -0.54 0.95 1.69 sees 0.12 1.34 0.09
 86 moves -1.86 1.18 0.34 sees 0.08 1.4 0.08
 90 moves -2.23 1.28 -0.26 sees 0.06 1.44 0.06
 93 moves -2.29 1.35 -0.63 sees 0.05 1.45 0.04
 95 moves -2.2 1.38 -0.81 sees 0.04 1.47 0.03
 96 moves -2.11 1.41 -1.05 sees 0.03 1.48 -0.01
 98 moves -1.74 1.48 -1.47 sees -0.01 1.53 -0.11
100 moves -1.23 1.53 -1.81 sees -0.04 1.59 -0.22
101 camera boss 0.52 1.06 11.05 sees 0.37 2.28 4.93 angle 45 tilt 0
115 moves 0.52 1.06 11.05 sees 0.25 2.22 4.93
126 moves 0.52 1.06 11.05 sees 0.52 2.16 4.93
150 moves 0.52 1.06 11.05 sees 0.37 2.22 4.93
161 moves 0.52 1.06 11.05 sees 0.38 2.18 4.93
""",
    "b03sb00": """\
# How the story presents Dragon.
scene 243
  0 camera boss -2.52 2.2 -1.71 sees 0.13 2.47 7.25 angle 28.8 tilt -6.7
  0 plays 010
  6 moves -2.65 2.2 -1.63 sees 0.13 2.47 7.26
 16 moves -3.3 2.19 -1.22 sees 0.09 2.46 7.3
 46 moves -6.3 2.15 0.68 sees -0.08 2.43 7.47
 59 moves -6.83 2.15 1.01 sees -0.11 2.42 7.5
 60 camera player 4.79 0.2 -3.25 sees 0.19 2.32 2.53 angle 23.2 tilt -6.7
 73 moves 4.34 0.2 -3.45 sees 0.22 2.31 2.54
104 moves 1.72 0.2 -4.58 sees 0.43 2.28 2.57
114 moves 1.17 0.2 -4.81 sees 0.48 2.27 2.57
120 moves 1.07 0.2 -4.86 sees 0.49 2.27 2.57
121 camera player 1.37 1.57 1.89 sees 1.37 1.57 0.02 angle 31.4 tilt -6.7
127 moves 1.34 1.57 1.88 sees 1.34 1.56 0.01
137 moves 1.14 1.54 1.84 sees 1.14 1.54 -0.03
168 moves 0.21 1.44 1.64 sees 0.21 1.43 -0.23
181 moves 0.06 1.42 1.61 sees 0.06 1.41 -0.26
182 camera boss -2.81 2.09 24.99 sees 1.04 1.47 3.17 angle 28 tilt -4.1
190 moves -2.76 2.19 24.58 sees 1.09 1.47 2.71 tilt -3.8
205 moves -2.48 2.86 21.44 sees 1.37 1.6 -0.44 tilt -2
223 moves -2.03 4.21 12.87 sees 1.81 2.32 -9.05 tilt 0.8
231 moves -1.88 5.95 9.87 sees 1.97 9.68 -12 tilt 1.7
234 moves -1.84 6.65 9.06 sees 2.01 13.44 -12.79 tilt 2
239 moves -1.8 7.49 8.23 sees 2.05 18.32 -13.6 tilt 2.2
242 moves -1.79 7.66 8.09 sees 2.06 19.33 -13.74 tilt 2.3
""",
    "b10sw00": """\
# How the story presents Spirit of the Magic Mirror.
scene 183
  0 camera player -0.02 0.99 -1.09 sees -0.06 2.21 3.45 angle 21.7 tilt 0
  0 plays 050
  5 moves -0.14 0.95 -1.24 sees 0.1 2.16 3.44 angle 23.5
 14 moves -0.29 0.91 -1.35 sees 0.2 2.09 3.44 angle 28.1
 43 moves -0.71 0.76 -1.41 sees 0.32 2.03 3.44 angle 45.4
 54 moves -0.8 0.73 -1.41 sees 0.34 2.02 3.43 angle 49.2
 60 moves -0.82 0.73 -1.41 angle 49.8
 61 camera player -0.64 1.82 1.62 sees 0 1.39 0.23 angle 19.3 tilt -10.4
 61 plays 012
 74 moves -0.72 1.78 1.56 sees 0 1.38 0.23
105 moves -1.19 1.52 1.22 sees -0.01 1.38 0.21
121 moves -1.31 1.45 1.13 sees -0.01 1.37 0.21
122 camera boss 1.47 1.67 4.44 sees -0.38 1.81 0 angle 45 tilt 0
128 moves 1.48 1.72 4.42 sees -0.39 1.8 0.01
138 moves 1.54 1.97 4.31 sees -0.42 1.76 0.01
169 moves 1.83 3.16 3.8 sees -0.6 1.54 0.06
182 moves 1.88 3.36 3.72 sees -0.63 1.5 0.06
""",
    "b20cd00": """\
# How the story presents Lucifer.
scene 244
  0 camera player -0.98 0.73 -2.04 sees -0.67 0.57 0.33 angle 45 tilt -6.7
 16 moves -1.1 0.79 -2
 47 moves -1.56 1.02 -1.84
 60 moves -1.64 1.06 -1.81
 61 camera boss -4.13 3.51 -3.29 sees -1.06 1.61 0.93 angle 45 tilt -6.7
 74 moves -4.28 3.55 -3.12 sees -1.12 1.64 1.01
105 moves -5.19 3.77 -2.1 sees -1.47 1.8 1.5
121 moves -5.41 3.83 -1.85 sees -1.56 1.84 1.62
122 camera player 0.99 0.54 4.46 sees -0.47 0.86 0.64 angle 45 tilt -6.7
124 moves 0.99 0.56 4.35 sees -0.46 0.86 0.64
126 moves 0.99 0.6 4.04 sees -0.42 0.87 0.62
130 moves 1 0.75 3.06 sees -0.3 0.9 0.57
133 moves 1.01 0.88 2.18 sees -0.19 0.93 0.53
135 moves 1.02 0.96 1.61 sees -0.11 0.95 0.5
137 moves 1.02 1.04 1.12 sees -0.04 0.96 0.47
141 moves 1.02 1.13 0.53 sees 0.07 0.99 0.42
147 moves 1.02 1.13 0.5 sees 0.15 1 0.38
152 moves 1.02 1.13 0.5 sees 0.14 0.99 0.37
162 moves 1.02 1.13 0.5 sees 0.08 1.05 0.39
169 moves 1.02 1.13 0.5 sees 0.1 1.04 0.41
182 moves 1.02 1.13 0.5 sees 0.09 1.02 0.38
183 camera boss -1.2 1.11 7.85 sees 0.74 0.9 0.1 angle 28 tilt -2.3
205 moves -1.2 1.11 7.85 sees 0.67 1.02 0
213 moves -1.2 1.11 7.85 sees 0.72 1.16 -0.02
226 moves -1.2 1.11 7.85 sees 0.63 1.23 0.03
231 moves -1.2 1.11 7.85 sees 0.66 1.12 0.06
236 moves -1.2 1.11 7.85 sees 0.7 0.73 0.08
241 moves -1.2 1.11 7.85 sees 0.79 1.07 -0.27
243 moves -1.2 1.11 7.85 sees 0.74 1.16 0.1
""",
    "b20ls00": """\
# How the story presents Experiment 221.
scene 244
  0 camera player -0.98 0.73 -2.04 sees -0.67 0.85 0.33 angle 45 tilt -6.7
 16 moves -1.1 0.79 -2
 47 moves -1.56 1.02 -1.84
 60 moves -1.64 1.06 -1.81
 61 camera boss -4.13 3.34 -3.29 sees -1.06 1.44 0.93 angle 36.8 tilt -6.7
 77 moves -4.35 3.4 -3.04 sees -1.15 1.48 1.05
108 moves -5.26 3.62 -2.02 sees -1.5 1.65 1.54
121 moves -5.41 3.66 -1.85 sees -1.56 1.67 1.62
122 camera player 0.99 0.86 4.46 sees -0.47 1.18 0.64 angle 45 tilt -6.7
124 moves 0.99 0.87 4.35 sees -0.46 1.18 0.64
126 moves 0.99 0.92 4.04 sees -0.42 1.19 0.62
130 moves 1 1.07 3.06 sees -0.3 1.22 0.57
133 moves 1.01 1.2 2.18 sees -0.19 1.25 0.53
135 moves 1.02 1.28 1.61 sees -0.11 1.27 0.5
137 moves 1.02 1.36 1.12 sees -0.04 1.28 0.47
141 moves 1.02 1.45 0.53 sees 0.07 1.31 0.42
147 moves 1.02 1.45 0.5 sees 0.15 1.32 0.38
152 moves 1.02 1.45 0.5 sees 0.14 1.31 0.37
162 moves 1.02 1.45 0.5 sees 0.08 1.37 0.39
169 moves 1.02 1.45 0.5 sees 0.1 1.36 0.41
182 moves 1.02 1.45 0.5 sees 0.09 1.34 0.38
183 camera boss -0.39 0.52 3 sees 0.14 0.26 0.1 angle 19.5 tilt -2.3
195 moves -0.39 0.52 3 sees 0.07 0.3 0.05
207 moves -0.39 0.52 3 sees 0.06 0.41 0
213 moves -0.39 0.52 3 sees 0.11 0.44 -0.02
226 moves -0.39 0.52 3 sees 0.02 0.51 0.03
231 moves -0.39 0.52 3 sees 0.06 0.44 0.06
236 moves -0.39 0.52 3 sees 0.1 0.21 0.08
239 moves -0.39 0.52 3 sees 0.16 0.29 -0.18
241 moves -0.39 0.52 3 sees 0.19 0.4 -0.27
242 moves -0.39 0.52 3 sees 0.18 0.44 -0.17
243 moves -0.39 0.52 3 sees 0.14 0.45 0.1
""",
}
