const canvas = document.getElementById('heartCanvas');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

const overlayText = document.getElementById('overlayText');

const particleCount = 400;
let particles = [];
let state = 'heart'; // heart, scatter

let angleX = 0, angleY = 0, angleZ = 0;
let drag = false;
let lastMouse = {x:0, y:0};
let zoomFactor = 1;

let selectedParticle = null;
let viewingFull = false;

// ================= SLIDE 2D =================
let slide2DMode = false;
let slideParticles = [];
let slideSelected = null;

// ================= LOAD TEXTURES =================
const images = [];
let loadedCount = 0;
for(let i=1;i<=40;i++){
    const img = new Image();
    img.src = 'assets/img' + i + '.jpg';
    img.onload = () => {
        images.push(img);   
        loadedCount++;
        if(loadedCount === 40){
            createParticles();
            assembleSphere();
            animate();
        }
    };
    img.onerror = () => {
        loadedCount++;
        if(loadedCount === 40 && images.length>0){
            createParticles();
            assembleSphere();
            animate();
        }
    };
}

// ================= PARTICLES =================
function createParticles(){
    particles = [];
    for(let i=0;i<particleCount;i++){
        const tex = images[Math.floor(Math.random()*images.length)];
        particles.push({
            x:(Math.random()-0.5)*400,
            y:(Math.random()-0.5)*400,
            z:(Math.random()-0.5)*400,
            texture: tex,
            target:null
        });
    }
}

// ================= SPHERE SHAPE =================
function sphereFunc(theta, phi){
    const r = 200;
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.sin(phi) * Math.sin(theta);
    const z = r * Math.cos(phi);
    return {x, y, z};
}

function assembleSphere(){
    particles.forEach((p)=>{
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2*Math.random()-1);
        p.target = sphereFunc(theta, phi);
    });
}

// ================= SCATTER 3D =================
function scatterParticles(){
    particles.forEach(p=>{
        const angle1 = Math.random() * Math.PI*2;
        const angle2 = Math.acos(2*Math.random()-1);
        const r = 400;
        p.target = {
            x: r * Math.sin(angle2) * Math.cos(angle1),
            y: r * Math.sin(angle2) * Math.sin(angle1),
            z: r * Math.cos(angle2)
        };
    });
}

// ================= SLIDE 2D INIT =================
function initSlide2D(){
    slideParticles = particles.map((p,i)=>{
        return {
            texture: p.texture,
            x: (i%2) * 160 - 80,
            y: -H/2 - Math.floor(i/2)*200,
            vy: 1 + Math.random()
        };
    });
    slide2DMode = true;
}

// ================= PROJECTION =================
function project(x,y,z){
    const scale = 600/(600+z) * zoomFactor;
    return { x: x*scale + W/2, y: -y*scale + H/2, scale };
}

// ================= DRAW =================
function draw(){
    ctx.clearRect(0,0,W,H);

    const nonSelected = [];
    let selected = null;

    particles.forEach(p=>{
        if(p.target && !(viewingFull && p===selectedParticle)){
            p.x += (p.target.x - p.x)*0.05;
            p.y += (p.target.y - p.y)*0.05;
            p.z += (p.target.z - p.z)*0.05;
        }

        let x = p.x, y = p.y, z = p.z;

        // X rotation
        const cosX = Math.cos(angleX), sinX = Math.sin(angleX);
        let y1 = y*cosX - z*sinX;
        let z1 = y*sinX + z*cosX;

        // Y rotation
        const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
        let x1 = x*cosY + z1*sinY;
        let z2 = -x*sinY + z1*cosY;

        // Z rotation
        const cosZ = Math.cos(angleZ), sinZ = Math.sin(angleZ);
        let x2 = x1*cosZ - y1*sinZ;
        let y2 = x1*sinZ + y1*cosZ;

        // viewingFull
        if(viewingFull && p===selectedParticle){
            const centerX=0, centerY=0, centerZ=-300;
            x2 += (centerX-x2)*0.1;
            y2 += (centerY-y2)*0.1;
            z2 += (centerZ-z2)*0.1;
        }

        const proj = project(x2,y2,z2);
        p._proj = proj;

        if(p === selectedParticle){
            selected = {p, proj};
        } else {
            nonSelected.push({p, proj});
        }
    });

    // vẽ non-selected
    nonSelected.forEach(({p, proj})=>{
        const scaleFactor = 0.03;
        const drawWidth = p.texture.width * scaleFactor * proj.scale;
        const drawHeight = p.texture.height * scaleFactor * proj.scale;
        ctx.drawImage(p.texture, proj.x - drawWidth/2, proj.y - drawHeight/2, drawWidth, drawHeight);
    });

    // vẽ selected cuối cùng
    if(viewingFull && selected){
        const p = selected.p;
        const proj = selected.proj;
        const scale = Math.min(W,H) * 0.8;
        const aspect = p.texture.width / p.texture.height;
        const drawWidth = scale;
        const drawHeight = scale / aspect;
        ctx.drawImage(p.texture, proj.x - drawWidth/2, proj.y - drawHeight/2, drawWidth, drawHeight);
    }
}

// ================= DRAW SLIDE 2D =================
function drawSlide2D(){
    ctx.clearRect(0,0,W,H);
    slideParticles.forEach(p=>{
        p.y += p.vy;
        if(p.y > H/2) p.y = -H/2;
        const proj = {x: p.x + W/2, y: p.y + H/2};
        const scaleFactor = 0.3;
        const drawWidth = p.texture.width * scaleFactor;
        const drawHeight = p.texture.height * scaleFactor;
        ctx.drawImage(p.texture, proj.x - drawWidth/2, proj.y - drawHeight/2, drawWidth, drawHeight);
    });

    if(slideSelected){
        const scale = Math.min(W,H) * 0.8;
        const aspect = slideSelected.texture.width / slideSelected.texture.height;
        const drawWidth = scale;
        const drawHeight = scale / aspect;
        ctx.drawImage(slideSelected.texture, W/2 - drawWidth/2, H/2 - drawHeight/2, drawWidth, drawHeight);
    }
}

// ================= ANIMATE =================
function animate(){
    requestAnimationFrame(animate);
    if(slide2DMode){
        drawSlide2D();
    } else {
        if(!drag && state==='heart'){
            angleX += 0.002;
            angleY += 0.001;
            angleZ += 0.0015;
        }
        draw();
    }
}

// ================= EVENTS =================
window.addEventListener('resize', ()=>{
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
});

canvas.addEventListener('mousedown', e=>{
    drag = true;
    lastMouse.x = e.clientX;
    lastMouse.y = e.clientY;
});
canvas.addEventListener('mouseup', e=>{
    drag = false;
});
canvas.addEventListener('mousemove', e=>{
    if(drag){
        const dx = e.clientX - lastMouse.x;
        const dy = e.clientY - lastMouse.y;
        angleY += dx*0.005;
        angleX += dy*0.005;
        lastMouse.x = e.clientX;
        lastMouse.y = e.clientY;
    }
});

// ================= ZOOM =================
canvas.addEventListener('wheel', e=>{
    if(state==='scatter' && !viewingFull){
        zoomFactor += e.deltaY* -0.001;
        zoomFactor = Math.max(0.5, Math.min(10, zoomFactor));
    }
});

// ================= CLICK XEM FULL =================
canvas.addEventListener('click', e=>{
    if(slide2DMode && !slideSelected){
        const x = e.clientX, y = e.clientY;
        for(let p of slideParticles){
            const scaleFactor = 0.3;
            const drawWidth = p.texture.width * scaleFactor;
            const drawHeight = p.texture.height * scaleFactor;
            const px = p.x + W/2;
            const py = p.y + H/2;
            if(x >= px - drawWidth/2 && x <= px + drawWidth/2 &&
               y >= py - drawHeight/2 && y <= py + drawHeight/2){
                   slideSelected = p;
                   break;
            }
        }
    } else if(slideSelected){
        slideSelected = null;
    } else if(state==='scatter' && !viewingFull){
        for(let p of particles){
            const proj = p._proj;
            const s = Math.max(p.texture.width, p.texture.height) * proj.scale/200;
            if(e.clientX >= proj.x-s && e.clientX <= proj.x+s &&
               e.clientY >= proj.y-s && e.clientY <= proj.y+s){
                   selectedParticle = p;
                   viewingFull = true;
                   break;
            }
        }
    } else if(viewingFull){
        const proj = selectedParticle._proj;
        const scale = Math.min(W,H)*0.3;
        const drawWidth = scale;
        const drawHeight = scale / (selectedParticle.texture.width / selectedParticle.texture.height);
        if(!(e.clientX >= proj.x-drawWidth/2 && e.clientX <= proj.x+drawWidth/2 &&
             e.clientY >= proj.y-drawHeight/2 && e.clientY <= proj.y+drawHeight/2)){
            viewingFull = false;
            selectedParticle = null;
        }
    }
});

// ================= DOUBLE CLICK =================
canvas.addEventListener('dblclick', ()=>{
    if(viewingFull) return;
    if(state==='heart'){
        state='scatter';
        overlayText.style.display='none';
        scatterParticles();
    } else if(state==='scatter'){
        state='heart';
        overlayText.style.display='none';
        assembleSphere();
        slide2DMode = false; // tắt slide 2D
    }
});
