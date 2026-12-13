"""楹树下的钟声 / The Jacaranda Bell, original short score for the Kensington miniature.
Requires NumPy, SciPy and FFmpeg w/ libmp3lame. All sounds are synthesized here;
no recordings, plugins, MIDI files, samples or external assets. Standalone app
only needs the resulting MP3 payload. Two 0.5s circular handles protect the
46.0s interior from gapless metadata and MP3 priming differences across browsers.
"""
from pathlib import Path
from subprocess import run
import math
import numpy as np
from scipy import fft, signal

here = Path(__file__).resolve().parent
S, T = 32000, 46
N = S*T
bar, beat = T/16, T/64
rng = np.random.default_rng(843864)
tau = 2*math.pi
piano, air, throw = (np.zeros((N,2), dtype=np.float32) for _ in range(3))

def midi(name):
    if not isinstance(name,str): return name
    return (int(name[-1])+1)*12 + {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[name[0]]+('#' in name)
def hz(note):
    return 440*2**((midi(note)-69)/12)
def env(t,delay,length):
    return (1-np.exp(-t/delay))*np.exp(-t/length)
def buf(seconds):
    return np.arange(round(S*seconds))/S
def pan(amount):
    return np.sqrt(np.array([1-amount,1+amount]))
def wrap(bus,sec,x):
    start=round(sec*S)%N
    l=min(N-start,len(x))
    bus[start:start+l]+=x[:l]
    if l<len(x): bus[:len(x)-l]+=x[l:]
def noise(seconds,frange):
    u=rng.standard_normal(round(S*seconds))
    u=signal.sosfilt(signal.butter(2,frange,'band',fs=S,output='sos'),u)
    return u/np.std(u)

# Gentle felt hammers: stretched partials, finite decays, paired imperfect strings,
# and a tiny filtered attack; higher registers decay into the background.
def key(pos,note,strength,where=0,kind='felt'):
    f=hz(note); high=f/440
    off=pos*beat + rng.normal(0,.009)
    if kind=='plink':
        t=buf(2.7)
        mod=0.11*np.sin(t*tau*f*1.997)*np.exp(-t/.16)
        z=np.sin(t*tau*f+mod)*env(t,.005,.38) + .14*np.sin(t*tau*f*3.011)*env(t,.002,.11)
        z+=.10*np.sin(t*tau*f*1.003)*env(t,.017,.72)
        z*=strength*.70
    elif kind=='bass':
        t=buf(4.7)
        p=t*tau*f
        z=(np.sin(p)+.38*np.sin(p*2.0005+.3)+.12*np.sin(p*3.001)+.025*np.sin(p*4.004))*env(t,.047,1.43)
        z*=np.clip((4.45-t)/1.44,0,1)**2*strength
    else:
        decay=min(1.5,.91/(high**.39))
        t=buf(min(6.9,6.7*decay))
        z=np.zeros_like(t)
        detune=rng.uniform(.00052,.00131)
        for order,weight in enumerate([1,.39,.19,.088,.061,.033,.019,.012],1):
            if f*order>8500: break
            p=tau*f*order*(1+(.000043+.000027*high)*order*order)*t
            unison=.72*np.sin(p) + .28*np.sin(p*(1+detune)+.27*(order%3))
            e=env(t,.008/(order**.55),decay/(order**.89))
            z+=weight*unison*e
        hit=noise(.13,(350,min(5600,1700+2*f)))
        z[:len(hit)]+=.022*hit*env(t[:len(hit)],.0019,.017)
        z*=strength*min(1.2,high**(-.24))
    z[-140:] *= np.linspace(1,0,140)
    wrap(piano, off, z[:,None]*pan(where))
    if kind!='bass':
        wrap(throw, off, z[:,None]*pan(-where))
def pad(pos,chord,volume=1):
    # Independently wandering stereo harmonics; overlap exactly one beat.
    t=buf(bar+1.66)
    shape=np.sin(.5*np.pi*np.minimum(t/1.12,1))**2
    shape*=np.sin(.5*np.pi*np.clip((bar+1.66-t)/1.75,0,1))**2
    for i,note in enumerate(chord):
        f=hz(note)
        where=(-.4,.42,-.2,.32,-.28)[i%5]
        z=np.zeros((len(t),2))
        for voice in (-1,1):
            q=rng.uniform(-np.pi,np.pi)
            p=tau*f*(1+voice*.0016)*t + .27*np.sin((1.4+voice*.23)*t+q) + q
            y=np.sin(p) + .24*np.sin(2*p+.7) + .107*np.sin(3*p+.45) + .048*np.sin(4*p+.7) + .019*np.sin(6*p+.5)
            a=1+.095*np.sin(2.4*t+q)
            z+=(a*y)[:,None]*pan(where+voice*.34)
        wrap(air,pos*beat-.74, z*(shape*volume*.042*min(1.1,(f/330)**(-.44)))[:,None])

# [bass, inner chord, moving top line]. Each phrase leaves room for the answer.
chords=[('G2','D3 B3 D4 F#4'),('E2','B2 G3 B3 D4'),('C3','G3 B3 D4 E4'),('D2','A2 F#3 A3 C4'),('B2','F#3 A3 D4 E4'),('E2','B2 E3 G3 B3'),('A2','E3 G3 C4 B3'),('D2','A2 F#3 B3 E4')]
tunes=['B4 D5 A4 G4 D4','G4 A4 B4','E5 D5 B4 G4','D4 A4 F#4 D4','F#4 D5 B4 A4','G4 B4 E5 D5','C5 B4 A4 G4','F#4 A4 D5','B4 D5 A4 G4 D4','F#4 A4 B4 D5','E5 D5 C5 B4','A4 D5 F#5','G5 F#5 E5 B4','G4 B4 D5 E5','C5 A4 G4','F#4 D4 A4']
score=[]
for n,words in enumerate(tunes):
    b,k=chords[[0,1,2,3,4,5,6,7,0,4,2,3,5,2,6,7][n]]
    notes=words.split()
    times={3:[.13,1.61,2.94],4:[.09,.92,2.06,3.25],5:[.07,.71,1.44,2.53,3.27]}[len(notes)]
    score.append((b,k,[(t+.1*(n%2),q,rng.uniform(.34,.55)) for t,q in zip(times,notes)]))
for i,(bass,notes,melody) in enumerate(score):
    pos=i*4
    chord=notes.split()
    pad(pos,chord,1.15 if i in (10,12,13,14) else 1)
    key(pos+.02,bass,.44 if i not in (3,7,15) else .36,0,'bass')
    # Left hand: staggered, never a block chord. A few low fifths breathe out late.
    places=[(.08,0,.28),(.86,2,.28),(1.59,1,.27),(2.78,3,.22)] if i%2==0 else [(.09,1,.27),(.67,2,.24),(1.78,0,.21),(3.28,2,.23)]
    for when,j,v in places[:3 if i in (3,4,7,11,14,15) else 4]:
        key(pos+when,chord[j],v*rng.uniform(.90,1.09),-.4+.19*j)
    if i in (3,13): key(pos+2.59,'D4',.21,-.14)
    for when,note,v in melody:
        key(pos+when,note,v,(midi(note)-69)*.021+.055)
for pos,note in [(1,'D6'),(2.75,'B5'),(10.5,'E6'),(12.25,'D6'),(16.25,'B5'),(19.25,'A5'),(24.7,'G5'),(28,'A5'),(30,'D6'),(40.5,'E6'),(42,'B5'),(44,'A5'),(47.75,'D6'),(48.5,'G6'),(49,'E6'),(49.5,'D6'),(51,'B5'),(53,'G5'),(56.5,'E5'),(60.25,'A5')]:
    key(pos,note,.167,rng.choice([-.51,.58]),'plink')

def circulate(x,h):
    y=signal.oaconvolve(x,h,mode='full')
    y[:len(y)-len(x)]+=y[len(x):]
    return y[:len(x)]
def reverb(x):
    t=buf(3.8)
    # Early reflections are pushed out of the attack; tail loses treble first.
    ir=noise(3.8,(140,4750))*np.exp(-t/.34)+noise(3.8,(175,1580))*np.exp(-t/.68)
    ir*=np.minimum(t/.07,1)**2
    ir*=.21/np.linalg.norm(ir)
    ir[int(.035*S)]+=.078
    ir[int(.053*S)]+=.044
    return circulate(x,ir)
for c in range(2):
    piano[:,c]+=reverb(throw[:,c]*.75+throw[:,1-c]*.25+air[:,1-c]*.79)
    piano[:,c]+=.095*np.roll(throw[:,c],round(beat*S*.755))+.042*np.roll(throw[:,1-c],round(beat*S*1.51))

# A quiet stereo wash: circularly filter the noise.
def band(lo,hi):
    f=fft.rfftfreq(N,1/S)
    w=1/np.sqrt((1+(lo/(f+.1))**6)*(1+(f/hi)**6))
    z=fft.irfft(fft.rfft(rng.standard_normal(N))*w)
    return z/np.std(z)
t=buf(T)
swell=(.5+.5*np.sin(tau*t*8/T+.62*np.sin(tau*t*3/T)))**2
shared=band(105,590)
for c in range(2):
    wave=.4+.3*np.sin(tau*t*9/T+2*c)+.2*np.sin(tau*t*14/T+c)
    air[:,c]+=(shared*.58+band(190,790)*.77)*(.006+.002*swell)
    air[:,c]+=band(690,3400)*(.001+(.004+.002*wave)*swell)+band(3000,6300)*(.0009+.002*wave)
# One very light saturator. Time-invariant band limit and gain preserve wrap.
mix=(piano+air).astype(np.float64)
for c in range(2):
    f=fft.rfftfreq(N,1/S)
    weight=1/np.sqrt((1+(41/(f+.01))**8)*(1+(f/8600)**10))
    mix[:,c]=fft.irfft(fft.rfft(mix[:,c])*weight)
mix=np.tanh(.70*mix)
mix*=.145/np.sqrt(np.mean(mix**2))
mix*=min(1,.79/np.abs(mix).max())
print('peak',20*np.log10(abs(mix).max()),'rms',10*np.log10(np.mean(mix**2)), 'mono corr',np.corrcoef(mix.T)[0,1])
handles=np.concatenate([mix[-(S//2):],mix,mix[:S//2]]).astype('<f4')
dst=here/'campus.mp3'
run(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','f32le','-ar',str(S),'-ac','2','-i','pipe:0',
     '-map_metadata','-1','-codec:a','libmp3lame','-b:a','80k','-joint_stereo','1','-compression_level','1',
     '-metadata','title=The Jacaranda Bell','-write_xing','1',str(dst)],input=handles.tobytes(),check=True)
print(dst.name, dst.stat().st_size,'bytes')
