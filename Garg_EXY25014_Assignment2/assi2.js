////////////////////////////////////////////////////////////////////////
//  A simple WebGL program to draw a 3D cube wirh basic interaction.
//

var gl;
var canvas;

var fs;
var gs;
var ps;
var shaderProgram;
var flatshaderprogram;
var gouraudshaderprogram;
var  phongshaderprogram;

var matrixStack = [];
var aPositionLocation;
var uColorLocation;
var uPMatrixLocation;
var uMMatrixLocation;
var uVMatrixLocation;
var uNormalMatrixLocation;
var uLightPosLocation;

var buf;
var indexBuf;
var cubeNormalBuf;
var spBuf;
var spIndexBuf;
var spNormalBuf;
var aNormalLocation;

var spVerts = [];
var spIndicies = [];
var spNormals = [];

var degreeflat1 = 0.0;
var degreeflat0 = 0.0;

var degreegou1 = 0.0;
var degreegou0 = 0.0;

var degreepho1 = 0.0;
var degreepho0 = 0.0;

var prevMouseX = 0.0;
var prevMouseY = 0.0;
var z=0.0;
// initialize model, view, and projection matrices
var vMatrix = mat4.create(); // view matrix
var mMatrix = mat4.create(); // model matrix
var pMatrix = mat4.create(); //projection matrix
var l=0.0;
// specify camera/eye coordinate system parameters
var eyePos = [0.0, 0.0, 2.0];
var COI = [0.0, 0.0, 0.0];
var viewUp = [0.0, 1.0, 0.0];
var col = [1.0, 1.0, 1.0,1.0];
var uLightPos= [1.8+l, 5.0, 1.0,1.0];
var color=[];
var zoom=0.0;

// Vertex shader code + flat shading
const vertexShaderCode = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uVMatrix;

out vec4 fragpos; 

void main() {
  mat4 modalv=uVMatrix*uMMatrix;
  fragpos = modalv*vec4(aPosition,1.0);
	
  
   gl_Position = uPMatrix*modalv*vec4(aPosition,1.0);
  gl_PointSize=5.0;
}`;

const fragShaderCode = `#version 300 es
precision mediump float;
in vec4 fragpos;
uniform vec4 uLightPos;
out vec4 fragColor;
uniform vec4 objColor;

void main() {

    vec3 N=normalize(cross(dFdx(fragpos.xyz),(dFdy(fragpos.xyz))));

    vec3 L=normalize((uLightPos-fragpos).xyz);
   vec3 V=normalize(-fragpos.xyz);
     vec3 R=normalize(reflect(-L,N));
    
    float specStrength=0.0;  
    float shininess=20.0; 
   float spec=pow(max(dot(V,R),0.0),shininess);
    vec3 specular=spec*vec3(1.0);

   float diff=max(dot(N,L),0.0);
   float kd=0.0; 
   vec3 diffuse=diff*objColor.rgb;

   float ka=0.7; // ambient strength
   vec3 ambient = ka*objColor.rgb;

   
  fragColor = vec4((ambient + specular + diffuse),1.0);

}`;

 // Vertex shader code + flat shading
const gouraudvertexShaderCode = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;

uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uVMatrix;

uniform vec4 uLightPos;

uniform vec4 objColor;

out vec4 col;


void main() {
mat4 modalv=uVMatrix*uMMatrix;
  vec4 fragpos=modalv*vec4(aPosition,1.0);
	mat3 ntm=transpose(inverse(mat3(uVMatrix*uMMatrix)));
  
   


   
  vec3 N=normalize((ntm)*aNormal);


     
  vec4 lp=uVMatrix*uLightPos;
  vec3 L=normalize((lp-fragpos).xyz);
  vec3 V=normalize(-fragpos.xyz);
  vec3 R=normalize(reflect(-L,N));

         
   
    float shininess=20.0; 
   float spec=pow(max(dot(V,R),0.0),shininess);
    vec3 specular=spec*vec3(1.0);

   
   float diff=max(dot(N,L),0.0);
   
   vec3 diffuse=diff*objColor.rgb;

   
   float ka=0.7; // ambient strength
   vec3 ambient = ka*objColor.rgb;
   

  col=vec4((diffuse+specular+ambient),1.0);

  
  gl_Position = uPMatrix*modalv*vec4(aPosition,1.0);
  gl_PointSize=5.0;
   

}`;

// Fragment shader code (phong lighting + flat shading)
const gouraudfragShaderCode = `#version 300 es
precision mediump float;

in vec4 col;

out vec4 fragColor;


void main() {
    fragColor=col;
   

}`; // Vertex shader code + flat shading
const phongvertexShaderCode = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
out vec4 fragpos;
out vec3 Normal;
out vec4 lp;
uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uVMatrix;
uniform vec4 uLightPos;



void main() {
  mat4 modalv=uVMatrix*uMMatrix;
  fragpos=modalv*vec4(aPosition,1.0);
	 mat3 normalMatrix=transpose(inverse(mat3(uVMatrix*uMMatrix))); 
   lp=uVMatrix*uLightPos;
  Normal=normalize((normalMatrix)*aNormal);
   gl_Position = uPMatrix*modalv*vec4(aPosition,1.0);
  gl_PointSize=5.0;
   
    
   
}`;

// Fragment shader code (phong lighting + flat shading)
const phongfragShaderCode = `#version 300 es
precision mediump float;

in vec4 fragpos;
in vec3 Normal;
in vec4 lp;

uniform vec4 objColor;

out vec4 col;

void main() {
   // compute  normal 
    vec3 N=normalize(Normal);


     //lighting vectors
    vec3 L=normalize((lp-fragpos).xyz);
   vec3 V=normalize(-fragpos.xyz);
     vec3 R=normalize(reflect(-L,N));

         // specular
    float shininess=20.0; // alpha (larger = smaller highlight)
   float spec=pow(max(dot(V,R),0.0),shininess);
    vec3 specular=spec*vec3(1.0);

   // diffuse term
   float diff=max(dot(N,L),0.0);
   vec3 diffuse=diff*objColor.rgb;

   // ambient
   float ka=0.7; // ambient strength
   vec3 ambient = ka*objColor.rgb;
   

  col=vec4((diffuse+specular+ambient),1.0);
  
   

}`; 
function vertexShaderSetup(vertexShaderCode) {
  shader = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(shader, vertexShaderCode);
  gl.compileShader(shader);
  // Error check whether the shader is compiled correctly
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    alert(gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

function fragmentShaderSetup(fragShaderCode) {
  shader = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(shader, fragShaderCode);
  gl.compileShader(shader);
  // Error check whether the shader is compiled correctly
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    alert(gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}
function pushMatrix(stack, m) {
  //necessary because javascript only does shallow push
  var copy = mat4.create(m);
  stack.push(copy);
}

function popMatrix(stack) {
  if (stack.length > 0) return stack.pop();
  else console.log("stack has no matrix to pop!");
}
// init shader 
function initShadersf() {
  shaderProgram = gl.createProgram();

  var vertexShader = vertexShaderSetup(vertexShaderCode);
  var fragmentShader = fragmentShaderSetup(fragShaderCode);

  // attach the shaders
  gl.attachShader(shaderProgram, vertexShader);
  gl.attachShader(shaderProgram, fragmentShader);
  //link the shader program
  gl.linkProgram(shaderProgram);

  // check for compilation and linking status
  if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    console.log(gl.getShaderInfoLog(vertexShader));
    console.log(gl.getShaderInfoLog(fragmentShader));
  }

  //finally use the program.
  gl.useProgram(shaderProgram);

  return shaderProgram;
}

function initShadersg() {
  shaderProgram = gl.createProgram();

  var vertexShader = vertexShaderSetup(gouraudvertexShaderCode);
  var fragmentShader = fragmentShaderSetup(gouraudfragShaderCode);

  // attach the shaders
  gl.attachShader(shaderProgram, vertexShader);
  gl.attachShader(shaderProgram, fragmentShader);
  //link the shader program
  gl.linkProgram(shaderProgram);

  // check for compilation and linking status
  if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    console.log(gl.getShaderInfoLog(vertexShader));
    console.log(gl.getShaderInfoLog(fragmentShader));
  }

  //finally use the program.
  gl.useProgram(shaderProgram);

  return shaderProgram;
}
function initShadersp() {
  shaderProgram = gl.createProgram();

  var vertexShader = vertexShaderSetup(phongvertexShaderCode);
  var fragmentShader = fragmentShaderSetup(phongfragShaderCode);

  // attach the shaders
  gl.attachShader(shaderProgram, vertexShader);
  gl.attachShader(shaderProgram, fragmentShader);
  //link the shader program
  gl.linkProgram(shaderProgram);

  // check for compilation and linking status
  if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    console.log(gl.getShaderInfoLog(vertexShader));
    console.log(gl.getShaderInfoLog(fragmentShader));
  }

  //finally use the program.
  gl.useProgram(shaderProgram);

  return shaderProgram;
}



function initGL(canvas) {
  try {
    gl = canvas.getContext("webgl2"); // the graphics webgl2 context
    gl.viewportWidth = canvas.width; // the width of the canvas
    gl.viewportHeight = canvas.height; // the height
  } catch (e) {}
  if (!gl) {
    alert("WebGL initialization failed");
  }
}

function degToRad(degrees) {
  return (degrees * Math.PI) / 180;
}




function initSphere(nslices, nstacks, radius) {
  var theta1, theta2;

  for (i = 0; i < nslices; i++) {
    spVerts.push(0);
    spVerts.push(-radius);
    spVerts.push(0);

    spNormals.push(0);
    spNormals.push(-1.0);
    spNormals.push(0);
  }

  for (j = 1; j < nstacks - 1; j++) {
    theta1 = (j * 2 * Math.PI) / nslices - Math.PI / 2;
    for (i = 0; i < nslices; i++) {
      theta2 = (i * 2 * Math.PI) / nslices;
      spVerts.push(radius * Math.cos(theta1) * Math.cos(theta2));
      spVerts.push(radius * Math.sin(theta1));
      spVerts.push(radius * Math.cos(theta1) * Math.sin(theta2));

      spNormals.push(Math.cos(theta1) * Math.cos(theta2));
      spNormals.push(Math.sin(theta1));
      spNormals.push(Math.cos(theta1) * Math.sin(theta2));
    }
  }

  for (i = 0; i < nslices; i++) {
    spVerts.push(0);
    spVerts.push(radius);
    spVerts.push(0);

    spNormals.push(0);
    spNormals.push(1.0);
    spNormals.push(0);
  }

  // setup the connectivity and indices
  for (j = 0; j < nstacks - 1; j++)
    for (i = 0; i <= nslices; i++) {
      var mi = i % nslices;
      var mi2 = (i + 1) % nslices;
      var idx = (j + 1) * nslices + mi;
      var idx2 = j * nslices + mi;
      var idx3 = j * nslices + mi2;
      var idx4 = (j + 1) * nslices + mi;
      var idx5 = j * nslices + mi2;
      var idx6 = (j + 1) * nslices + mi2;

      spIndicies.push(idx);
      spIndicies.push(idx2);
      spIndicies.push(idx3);
      spIndicies.push(idx4);
      spIndicies.push(idx5);
      spIndicies.push(idx6);
    }
}

function initSphereBuffer() {
  var nslices = 30; // use even number
  var nstacks = nslices / 2 + 1;
  var radius = 1.0;
  initSphere(nslices, nstacks, radius);

  spBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spVerts), gl.STATIC_DRAW);
  spBuf.itemSize = 3;
  spBuf.numItems = nslices * nstacks;

  spNormalBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spNormals), gl.STATIC_DRAW);
  spNormalBuf.itemSize = 3;
  spNormalBuf.numItems = nslices * nstacks;

  spIndexBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint32Array(spIndicies),
    gl.STATIC_DRAW
  );
  spIndexBuf.itemsize = 1;
  spIndexBuf.numItems = (nstacks - 1) * 6 * (nslices + 1);
}
function drawSphere(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
  gl.vertexAttribPointer(
    aPositionLocation,
    spBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf); 

  gl.vertexAttribPointer(aNormalLocation,spNormalBuf.itemSize,gl.FLOAT,false,0,0);


  // draw elementary arrays - triangle indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);

  gl.uniform4fv(uColorLocation, color);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);

  gl.drawElements(gl.TRIANGLES, spIndexBuf.numItems, gl.UNSIGNED_INT, 0);
  //gl.drawArrays(gl.LINE_STRIP, 0, buf.numItems); // show lines
  //gl.drawArrays(gl.POINTS, 0, buf.numItems); // show points
}

function initCubeBuffer() {
  var vertices = [
    // Front face
    -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    // Back face
    -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, -0.5,
    // Top face
    -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    // Bottom face
    -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5, 0.5, -0.5, -0.5, 0.5,
    // Right face
    0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5, 0.5, -0.5, 0.5,
    // Left face
    -0.5, -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5,
  ];
  buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  buf.itemSize = 3;
  buf.numItems = vertices.length / 3;

  var normals = [
    // Front face
    0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0,
    // Back face
    0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0,
    // Top face
    0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0,
    // Bottom face
    0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0,
    // Right face
    1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0,
    // Left face
    -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0,
  ];
  cubeNormalBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeNormalBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
  cubeNormalBuf.itemSize = 3;
  cubeNormalBuf.numItems = normals.length / 3;


  var indices = [
    0,
    1,
    2,
    0,
    2,
    3, // Front face
    4,
    5,
    6,
    4,
    6,
    7, // Back face
    8,
    9,
    10,
    8,
    10,
    11, // Top face
    12,
    13,
    14,
    12,
    14,
    15, // Bottom face
    16,
    17,
    18,
    16,
    18,
    19, // Right face
    20,
    21,
    22,
    20,
    22,
    23, // Left face
  ];
  indexBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(indices),
    gl.STATIC_DRAW
  );
  indexBuf.itemSize = 1;
  indexBuf.numItems = indices.length;
}
function drawCube(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.vertexAttribPointer(aPositionLocation, buf.itemSize,gl.FLOAT,false,0,0);


  // draw elementary arrays - triangle indices
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeNormalBuf);

 gl.vertexAttribPointer(aNormalLocation,cubeNormalBuf.itemSize,gl.FLOAT,false,0,0);


gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf);

  gl.uniform4fv(uColorLocation, color);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);

  gl.drawElements(gl.TRIANGLES, indexBuf.numItems, gl.UNSIGNED_SHORT, 0);
  //gl.drawArrays(gl.LINE_STRIP, 0, buf.numItems); // show lines
  //gl.drawArrays(gl.POINTS, 0, buf.numItems); // show points
}


//Main drawing routine
function drawScene() {
//v1
 gl.enable(gl.SCISSOR_TEST);    

  mat4.identity(vMatrix);
  vMatrix = mat4.lookAt(eyePos, COI, viewUp, vMatrix);

   
  mat4.identity(pMatrix);
  mat4.perspective(50+zoom, 500/500, 0.1, 500, pMatrix);

    fs=flatshaderprogram;
    gl.useProgram(fs);
    


        //get locations of attributes and uniforms declared in the shader
  aPositionLocation = gl.getAttribLocation(fs, "aPosition");
  aNormalLocation = gl.getAttribLocation(fs, "aNormal");
  uMMatrixLocation = gl.getUniformLocation(fs, "uMMatrix");
  uVMatrixLocation = gl.getUniformLocation(fs, "uVMatrix");
  uPMatrixLocation = gl.getUniformLocation(fs, "uPMatrix");
  // lighting uniforms

  uColorLocation = gl.getUniformLocation(fs, "objColor");
  uLightPosLocation = gl.getUniformLocation(fs, "uLightPos");
  
  gl.uniform4fv(uLightPosLocation,uLightPos); // light position 
  gl.enableVertexAttribArray(aPositionLocation);
    gl.enableVertexAttribArray(aNormalLocation);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);

    gl.viewport(0, 0, 500,500);
  gl.scissor(0,0,500,500);
  gl.clearColor(216/255, 216/255, 241/255, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

 



  //set up the model matrix
  mat4.identity(mMatrix);
  
  // transformations applied here on model matrix

  
    pushMatrix(matrixStack, mMatrix);

   
      mMatrix = mat4.rotate(mMatrix, degToRad(degreeflat0), [0, 1, 0]);
   mMatrix = mat4.rotate(mMatrix, degToRad(degreeflat1), [1, 0, 0]);
    pushMatrix(matrixStack, mMatrix);
  mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [0/255, 104/255, 148/255, 1]; 
    mMatrix = mat4.translate(mMatrix, [0.0, 0.24, 0.0]);
     
  mMatrix = mat4.scale(mMatrix, [0.22,0.22, 0.22]);

   
   drawSphere(color);

 mMatrix = popMatrix(matrixStack);
 pushMatrix(matrixStack, mMatrix);
   color = [122/255, 122/255, 85/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.0, -0.3, 0.0]);
         mMatrix = mat4.rotate(mMatrix, degToRad(30), [0, 1, 0]);

   mMatrix = mat4.scale(mMatrix, [0.4, 0.7, 0.4]);

drawCube(color);


  mMatrix = popMatrix(matrixStack);
  mMatrix = popMatrix(matrixStack);

 
    // v2  
 gs=gouraudshaderprogram;
    gl.useProgram(gs);
    
  
        //get locations of attributes and uniforms declared in the shader
  aPositionLocation = gl.getAttribLocation(gs, "aPosition");
  aNormalLocation = gl.getAttribLocation(gs, "aNormal");
  uMMatrixLocation = gl.getUniformLocation(gs, "uMMatrix");
  uVMatrixLocation = gl.getUniformLocation(gs, "uVMatrix");
  uPMatrixLocation = gl.getUniformLocation(gs, "uPMatrix");
  // lighting uniforms
  uColorLocation = gl.getUniformLocation(gs, "objColor");
  uLightPosLocation = gl.getUniformLocation(gs, "uLightPos");
  
  gl.uniform4fv(uLightPosLocation,uLightPos); 
  gl.enableVertexAttribArray(aPositionLocation);
    gl.enableVertexAttribArray(aNormalLocation);


    gl.viewport(500, 0, 500,500);
  gl.scissor(500,0,500,500);
  gl.clearColor(241/255, 216/255, 217/255, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

 



  //set up the model matrix
  mat4.identity(mMatrix);
  // transformations applied here on model matrix

  
    pushMatrix(matrixStack, mMatrix);
   mMatrix = mat4.rotate(mMatrix, degToRad(degreegou0), [0, 1, 0]);
   mMatrix = mat4.rotate(mMatrix, degToRad(degreegou1), [1, 0, 0]);
    pushMatrix(matrixStack, mMatrix);
  mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [128/255, 128/255, 128/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.0, -0.4, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.3,0.3, 0.3]);
   drawSphere(color);
  mMatrix = popMatrix(matrixStack);
 pushMatrix(matrixStack, mMatrix);
   color = [1/255, 101/255, 1/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [-0.31, -0.1, 0.0]);
      mMatrix = mat4.rotate(mMatrix, degToRad(-35), [0, 0, 1]);
   mMatrix = mat4.rotate(mMatrix, degToRad(-10), [0, 1, 0]);
  mMatrix = mat4.scale(mMatrix, [0.3,0.3, 0.3]);
drawCube(color);
mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [128/255, 128/255, 128/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [-0.15, 0.2, -0.07]);
  mMatrix = mat4.scale(mMatrix, [0.2,0.2, 0.2]);
   drawSphere(color);
mMatrix = popMatrix(matrixStack);
 pushMatrix(matrixStack, mMatrix);
   color = [1/255, 101/255, 1/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.09, 0.39, 0.0]);
      mMatrix = mat4.rotate(mMatrix, degToRad(32), [0, 0, 1]);
   mMatrix = mat4.rotate(mMatrix, degToRad(0), [0, 1, 0]);
  mMatrix = mat4.scale(mMatrix, [0.22,0.2, 0.2]);
drawCube(color);
mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [128/255, 128/255, 128/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [-0.0, 0.57, 0.00]);
  mMatrix = mat4.scale(mMatrix, [0.1,0.1, 0.1]);
   drawSphere(color);

  mMatrix = popMatrix(matrixStack);
  mMatrix = popMatrix(matrixStack);

 



  
    // v3
     ps=phongshaderprogram;
    gl.useProgram(ps);

        //get locations of attributes and uniforms declared in the shader
  aPositionLocation = gl.getAttribLocation(ps, "aPosition");
  aNormalLocation = gl.getAttribLocation(ps, "aNormal");
  uMMatrixLocation = gl.getUniformLocation(ps, "uMMatrix");
  uVMatrixLocation = gl.getUniformLocation(ps, "uVMatrix");
  uPMatrixLocation = gl.getUniformLocation(ps, "uPMatrix");

  // lighting uniforms

  uColorLocation = gl.getUniformLocation(ps, "objColor");
  uLightPosLocation = gl.getUniformLocation(ps, "uLightPos");
  
  gl.uniform4fv(uLightPosLocation,uLightPos); // light position 
  gl.enableVertexAttribArray(aPositionLocation);
    gl.enableVertexAttribArray(aNormalLocation);

  
    gl.viewport(1000, 0, 500,500);
  gl.scissor(1000,0,500,500);
  gl.clearColor(216/255, 241/255, 216/255, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  
  pushMatrix(matrixStack, mMatrix);
  mMatrix = mat4.translate(mMatrix, [0.0, -0.2, 0.0]);
   mMatrix = mat4.rotate(mMatrix, degToRad(degreepho0+30), [0, 1, 0]);
   mMatrix = mat4.rotate(mMatrix, degToRad(degreepho1), [1, 0, 0]);
   mMatrix = mat4.scale(mMatrix, [0.8,0.8, 0.8]);
    pushMatrix(matrixStack, mMatrix);
  mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [2/255, 143/255, 32/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.0, -0.4, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.3,0.3, 0.3]);
   drawSphere(color);
   mMatrix = popMatrix(matrixStack);
 pushMatrix(matrixStack, mMatrix);
   color = [120/255, 44/255, 13/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.0, -0.09, 0.0]);
   mMatrix = mat4.rotate(mMatrix, degToRad(0), [0, 1, 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(3), [1, 0, 0]);
  mMatrix = mat4.scale(mMatrix, [1.4,0.04, 0.4]);
drawCube(color);
 mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [55/255, 55/255, 111/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [-0.5, 0.12, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.2,0.2, 0.2]);
   drawSphere(color);
mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [17/255, 59/255, 69/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.5, 0.12, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.2,0.2, 0.2]);
   drawSphere(color);
mMatrix = popMatrix(matrixStack);
 pushMatrix(matrixStack, mMatrix);
   color = [157/255, 157/255, 1/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [-0.5, 0.33, 0.0]);
   mMatrix = mat4.rotate(mMatrix, degToRad(8), [1,0 , 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(-90), [0, 1, 0]);
  mMatrix = mat4.scale(mMatrix, [1.0,0.04, 0.4]);
drawCube(color);
mMatrix = popMatrix(matrixStack);
 pushMatrix(matrixStack, mMatrix);
   color = [46/255, 161/255, 128/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.5, 0.33, 0.0]);
   mMatrix = mat4.rotate(mMatrix, degToRad(8), [1, 0, 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(-90), [0, 1, 0]);
  mMatrix = mat4.scale(mMatrix, [1.0,0.04, 0.4]);
drawCube(color);
mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [179/255, 1/255, 179/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [-0.5, 0.52, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.17,0.17, 0.17]);
   drawSphere(color);
mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [124/255, 96/255, 30/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.5, 0.52, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.17,0.17, 0.17]);
   drawSphere(color);
   mMatrix = popMatrix(matrixStack);
 pushMatrix(matrixStack, mMatrix);
   color = [120/255, 44/255, 13/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.0, 0.7, 0.0]);
   mMatrix = mat4.rotate(mMatrix, degToRad(0), [0, 1, 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(3), [1, 0, 0]);
  mMatrix = mat4.scale(mMatrix, [1.4,0.04, 0.4]);
drawCube(color);
mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
 color = [94/255, 94/255, 117/255, 1]; 
   mMatrix = mat4.translate(mMatrix, [0.0, 1.0, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.3,0.3, 0.3]);
   drawSphere(color);


   mMatrix = popMatrix(matrixStack);
  mMatrix = popMatrix(matrixStack);

}
var activesphere=null;
function onMouseDown(event) {
  document.addEventListener("mousemove", onMouseMove, false);
  document.addEventListener("mouseup", onMouseUp, false);
  document.addEventListener("mouseout", onMouseOut, false);
let x=event.layerX ;
  let y=  event.layerY;
  if (y>=0&&y<=500) {
     if(x>=0 && x <500){
      activesphere=1;
     }
     else if(x>=500 && x<1000){
      activesphere=2;
     }
     else if(x>=1000 && x<1500){
      activesphere=3;
     }

    
  }
  else{
    activesphere="null";
  }
  if(activesphere!==null){
    prevMouseX = event.clientX;
    prevMouseY = canvas.height - event.clientY;
  }
}

function onMouseMove(event) {
  // make mouse interaction only within canvas
  if(!activesphere) return;
  let x=event.layerX ;
  let y=  event.layerY;
   let xmin=(activesphere-1)*500;
   let xmax=xmin+500;
  if (x>=xmin && x< xmax &&y >=0 && y<=500) {
    
    var mouseX = event.clientX;
    var diffX1 = mouseX - prevMouseX;
    prevMouseX = mouseX;

    

    var mouseY = canvas.height - event.clientY;
    var diffY2 = mouseY - prevMouseY;
    prevMouseY = mouseY;
   
    if(activesphere===1){
        degreeflat0 = degreeflat0 + diffX1 / 5;
         degreeflat1 = degreeflat1 - diffY2 / 5;

    }
   else if(activesphere===2){
        degreegou0 = degreegou0 + diffX1 / 5;
         degreegou1 = degreegou1 - diffY2 / 5;

    }
    else if(activesphere===3){
        degreepho0 = degreepho0 + diffX1 / 5;
         degreepho1 = degreepho1 - diffY2 / 5;

    }
    drawScene();
  }
}

function onMouseUp(event) {
  document.removeEventListener("mousemove", onMouseMove, false);
  document.removeEventListener("mouseup", onMouseUp, false);
  document.removeEventListener("mouseout", onMouseOut, false);
  activesphere=null;
}

function onMouseOut(event) {
  document.removeEventListener("mousemove", onMouseMove, false);
  document.removeEventListener("mouseup", onMouseUp, false);
  document.removeEventListener("mouseout", onMouseOut, false);
  activesphere=null;
}

function webGLStart() {
  canvas = document.getElementById("up");
  document.addEventListener("mousedown", onMouseDown, false);

  // initialize WebGL
  initGL(canvas);
 
  

  flatshaderprogram=initShadersf();
  gouraudshaderprogram=initShadersg();
  phongshaderprogram=initShadersp();

  
  //enable the attribute arrays
  

  //initialize buffers for the square

  initSphereBuffer();
  initCubeBuffer();
  document.getElementById("lightslider").addEventListener("input",function(e){
    l=parseFloat(e.target.value);
    uLightPos= [1.8+l, 5.0, 1.0,1.0];
    drawScene();
  })
  document.getElementById("zoomslider").addEventListener("input",function(e){
    zoom=parseFloat(e.target.value);
    drawScene();
  })
  drawScene();
}
