////////////////////////////////////////////////////////////////////////
// A simple WebGL program to draw simple 2D shapes with animation.
//

var gl;
var color;
var animation;
var degree0 = 0;
var degree1 = 0;
var sundeg=1.0;
var matrixStack = [];

// mMatrix is called the model matrix, transforms objects
// from local object space to world space.
var mMatrix = mat4.create();
var uMMatrixLocation;
var aPositionLocation;
var uColorLoc;

var circleBuf;
var circleIndexBuf;
var sqVertexPositionBuffer;
var sqVertexIndexBuffer;
let b;
const vertexShaderCode = `#version 300 es
in vec2 aPosition;
uniform mat4 uMMatrix;

void main() {
  gl_Position = uMMatrix*vec4(aPosition,0.0,1.0);
  gl_PointSize = 10.0;
}`;

const fragShaderCode = `#version 300 es
precision mediump float;
out vec4 fragColor;

uniform vec4 color;

void main() {
  fragColor = color;
}`;

function pushMatrix(stack, m) {
  //necessary because javascript only does shallow push
  var copy = mat4.create(m);
  stack.push(copy);
}

function popMatrix(stack) {
  if (stack.length > 0) return stack.pop();
  else console.log("stack has no matrix to pop!");
}

function degToRad(degrees) {
  return (degrees * Math.PI) / 180;
}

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

function initShaders() {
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

function initSquareBuffer() {
  // buffer for point locations
  const sqVertices = new Float32Array([
    0.5, 0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5,
  ]);
  sqVertexPositionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexPositionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, sqVertices, gl.STATIC_DRAW);
  sqVertexPositionBuffer.itemSize = 2;
  sqVertexPositionBuffer.numItems = 4;

  // buffer for point indices
  const sqIndices = new Uint16Array([0, 1, 2, 0, 2, 3]);
  sqVertexIndexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sqVertexIndexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sqIndices, gl.STATIC_DRAW);
  sqVertexIndexBuffer.itemsize = 1;
  sqVertexIndexBuffer.numItems = 6;
}

function drawSquare(color, mMatrix) {
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);

  // buffer for point locations
  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexPositionBuffer);
  gl.vertexAttribPointer(
    aPositionLocation,
    sqVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // buffer for point indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sqVertexIndexBuffer);

  gl.uniform4fv(uColorLoc, color);

  // now draw the square
  gl.drawElements(
    
    b,
    sqVertexIndexBuffer.numItems,
    
    gl.UNSIGNED_SHORT,
    
    0
  );
}

function initTriangleBuffer() {
  // buffer for point locations
  const triangleVertices = new Float32Array([0.0, 0.5, -0.5, -0.5, 0.5, -0.5]);
  triangleBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangleBuf);
  gl.bufferData(gl.ARRAY_BUFFER, triangleVertices, gl.STATIC_DRAW);
  triangleBuf.itemSize = 2;
  triangleBuf.numItems = 3;

  // buffer for point indices
  const triangleIndices = new Uint16Array([0, 1, 2]);
  triangleIndexBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleIndexBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangleIndices, gl.STATIC_DRAW);
  triangleIndexBuf.itemsize = 1;
  triangleIndexBuf.numItems = 3;
}

function drawTriangle(color, mMatrix) {
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);

  // buffer for point locations
  gl.bindBuffer(gl.ARRAY_BUFFER, triangleBuf);
  gl.vertexAttribPointer(
    aPositionLocation,
    triangleBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // buffer for point indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleIndexBuf);

  gl.uniform4fv(uColorLoc, color);

  // now draw the square
  gl.drawElements(
    b,
    triangleIndexBuf.numItems,
    gl.UNSIGNED_SHORT,
    0
  );
}
let arr = new Array();  
arr[0]=0.0;
arr[1]=0.0;
let radius=0.1;
let j=2;
let resolution=100;
for(let i=0;i<resolution;i++){
    let x=radius*Math.cos((i*2*Math.PI)/resolution);
    let y=radius*Math.sin((i*2*Math.PI)/resolution);
    arr[j]=x;
    arr[j+1]=y;
    j+=2;
}
let arr1 = new Array();  
let k=0;
for(let i=0; i<resolution; i++){
    arr1[k]   = 0;            // center
    arr1[k+1] = i+1;          // current vertex
    arr1[k+2] = (i+2 > resolution) ? 1 : i+2; // wrap back
    k += 3;
}

let r=arr1.length;
function initCircleBuffer(){

const circleVertices = new Float32Array(arr);
    circleBuf=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, circleBuf);
  gl.bufferData(gl.ARRAY_BUFFER, circleVertices, gl.STATIC_DRAW);
  circleBuf.itemSize = 2;
  circleBuf.numItems = resolution+1;

  // buffer for point indices
const circleIndices = new Uint16Array(arr1);
  circleIndexBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,circleIndexBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, circleIndices, gl.STATIC_DRAW);
  circleIndexBuf.itemsize = 1;
  circleIndexBuf.numItems = r;
}
function drawCircle(color, mMatrix) {
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);

  // buffer for point locations
  gl.bindBuffer(gl.ARRAY_BUFFER, circleBuf);
  gl.vertexAttribPointer(
    aPositionLocation,
    circleBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // buffer for point indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, circleIndexBuf);

  gl.uniform4fv(uColorLoc, color);

  // now draw the square
  gl.drawElements(
    b,
    circleIndexBuf.numItems,
    gl.UNSIGNED_SHORT,
    0
  );
}
function sun(){
         sundeg+=0.7;
    color=[1.0,1.0,1.0,1.0];
    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [-0.77, 0.79, 0.0]);
   mMatrix = mat4.rotate(mMatrix, degToRad(sundeg), [0.0, 0.0, 1.0]);
    drawCircle(color,mMatrix);
    pushMatrix(matrixStack, mMatrix);
   // circle done
    
    mMatrix = mat4.translate(mMatrix, [0.0, 0.12, 0.0]);
    mMatrix = mat4.scale(mMatrix, [-0.007, 0.05, 1.0]);
   drawSquare(color, mMatrix);
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    let degl=-35;
    mMatrix = mat4.rotate(mMatrix, degToRad(degl), [0.0, 0.0, 1.0]);
    mMatrix = mat4.translate(mMatrix, [0.0, 0.12, 0.0]);
    mMatrix = mat4.scale(mMatrix, [-0.007, 0.05, 1.0]);
    drawSquare(color, mMatrix);
     
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    let degllll=-90;
    mMatrix = mat4.rotate(mMatrix, degToRad(degllll), [0.0, 0.0, 1.0]);
    mMatrix = mat4.translate(mMatrix, [0.0, 0.12, 0.0]);
    mMatrix = mat4.scale(mMatrix, [-0.007, 0.05, 1.0]);
    drawSquare(color, mMatrix);
    
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    let degllllll=-130;
    mMatrix = mat4.rotate(mMatrix, degToRad(degllllll), [0.0, 0.0, 1.0]);
    mMatrix = mat4.translate(mMatrix, [0.0, 0.12, 0.0]);
    mMatrix = mat4.scale(mMatrix, [-0.007, 0.05, 1.0]);
    drawSquare(color, mMatrix);
    
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    let degllllllll=-180;
    mMatrix = mat4.rotate(mMatrix, degToRad(degllllllll), [0.0, 0.0, 1.0]);
    mMatrix = mat4.translate(mMatrix, [0.0, 0.12, 0.0]);
    mMatrix = mat4.scale(mMatrix, [-0.007, 0.05, 1.0]);
    drawSquare(color, mMatrix);

    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    let deg1=-220;
    mMatrix = mat4.rotate(mMatrix, degToRad(deg1), [0.0, 0.0, 1.0]);
    mMatrix = mat4.translate(mMatrix, [0.0, 0.12, 0.0]);
    mMatrix = mat4.scale(mMatrix, [-0.007, 0.05, 1.0]);
    drawSquare(color, mMatrix);
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    let deg2=-270;
    mMatrix = mat4.rotate(mMatrix, degToRad(deg2), [0.0, 0.0, 1.0]);
    mMatrix = mat4.translate(mMatrix, [0.0, 0.12, 0.0]);
    mMatrix = mat4.scale(mMatrix, [-0.007, 0.05, 1.0]);
    drawSquare(color, mMatrix);
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    let deg3=-320;
    mMatrix = mat4.rotate(mMatrix, degToRad(deg3), [0.0, 0.0, 1.0]);
    mMatrix = mat4.translate(mMatrix, [0.0, 0.12, 0.0]);
    mMatrix = mat4.scale(mMatrix, [-0.007, 0.05, 1.0]);
    drawSquare(color, mMatrix);
    mMatrix = popMatrix(matrixStack);
    mMatrix = popMatrix(matrixStack);
}
function cloud(){
     pushMatrix(matrixStack, mMatrix);
    color = [0.51, 0.51, 0.51, 1];
    mMatrix = mat4.translate(mMatrix, [-0.89, 0.49, 0.0]);
    pushMatrix(matrixStack, mMatrix);
    //c1
    mMatrix = mat4.scale(mMatrix, [1.9, 1.0, 1.0]);
    drawCircle(color, mMatrix);
    // c2
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    color = [1.0, 1.0, 1.0, 1];
    mMatrix = mat4.translate(mMatrix, [0.2,-0.03, 0.0])
    mMatrix = mat4.scale(mMatrix, [1.3, 0.7, 1.0]);
    drawCircle(color, mMatrix);
    // c3
    mMatrix = popMatrix(matrixStack);
    color = [0.51,0.51, 0.51, 1];
    mMatrix = mat4.translate(mMatrix, [0.4, -0.025, 0.0])
    mMatrix = mat4.scale(mMatrix, [1.0, 0.5, 1.0]);
    drawCircle(color, mMatrix);
    mMatrix = popMatrix(matrixStack);
}
function tree(){
  pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [0.75, 0.2, 0.0]);
    pushMatrix(matrixStack, mMatrix);

    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    color = [0.37, 0.267, 0.18, 1];
    Matrix = mat4.scale(mMatrix, [0.07, 0.44, 1.0]);
    drawSquare(color, mMatrix);
    
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    color = [0.0, 0.502, 0.0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0, 0.17, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.3,0.2, 1.0]);
     drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);

 pushMatrix(matrixStack, mMatrix);
    color = [0.0, 0.602, 0.0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0, 0.26, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.4,0.3, 1.0]);
     drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);

 pushMatrix(matrixStack, mMatrix);
    color = [0.0, 0.802, 0.0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0, 0.34, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.5,0.34, 1.0]);
     drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);
// tree 2
    pushMatrix(matrixStack, mMatrix);
   mMatrix = mat4.translate(mMatrix, [-0.3, 0.03, 0.0]);
    pushMatrix(matrixStack, mMatrix);

    color = [0.37, 0.267, 0.18, 1];
    Matrix = mat4.scale(mMatrix, [0.09, 0.49, 1.0]);
    drawSquare(color, mMatrix);
    
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    color = [0.0, 0.502, 0.0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0, 0.23, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.4,0.3, 1.0]);
     drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);

 pushMatrix(matrixStack, mMatrix);
    color = [0.0, 0.602, 0.0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0, 0.341, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.5,0.4, 1.0]);
     drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);

 pushMatrix(matrixStack, mMatrix);
    color = [0.0, 0.802, 0.0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0, 0.4, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.6,0.4, 1.0]);
     drawTriangle(color, mMatrix);
   mMatrix = popMatrix(matrixStack);

// tree 3

    pushMatrix(matrixStack, mMatrix);
   mMatrix = mat4.translate(mMatrix, [-0.3, 0.001, 0.0]);
    pushMatrix(matrixStack, mMatrix);

 
    color = [0.37, 0.267, 0.18, 1];
    Matrix = mat4.scale(mMatrix, [0.07, 0.49, 1.0]);
    drawSquare(color, mMatrix);
    
    mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    color = [0.0, 0.502, 0.0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0, 0.14, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.3,0.3, 1.0]);
     drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);

 pushMatrix(matrixStack, mMatrix);
    color = [0.0, 0.602, 0.0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0, 0.232, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.4,0.4, 1.0]);
     drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);

 pushMatrix(matrixStack, mMatrix);
    color = [0.0, 0.802, 0.0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0, 0.28, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.4,0.4, 1.0]);
     drawTriangle(color, mMatrix);
   mMatrix = popMatrix(matrixStack);
    mMatrix = popMatrix(matrixStack);
     mMatrix = popMatrix(matrixStack);
   mMatrix = popMatrix(matrixStack);
  
}
function mountains(){
  
   //m3
   pushMatrix(matrixStack, mMatrix);
    color = [0.569, 0.463, 0.329, 1];
   mMatrix = mat4.translate(mMatrix, [0.76, 0.064, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.9,0.15, 1.0]);
     drawTriangle(color, mMatrix);

//m1
 let tds=9;
 let tds4=-3;
 mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
     mMatrix = mat4.translate(mMatrix, [-0.69, 0.156, 0.0]);
     
     pushMatrix(matrixStack, mMatrix);
     mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    color = [0.37, 0.267, 0.18, 1];
            mMatrix = mat4.rotate(mMatrix, degToRad(tds4), [0.0, 0.0, 1.0]);

   mMatrix = mat4.translate(mMatrix, [-0.0, -0.059, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.8,0.2, 1.0]);
        mMatrix = mat4.rotate(mMatrix, degToRad(tds), [0.0, 0.0, 1.0]);

   drawTriangle(color, mMatrix);
   mMatrix = popMatrix(matrixStack);
   

let tds1=16;
let tds2=-5;
   pushMatrix(matrixStack, mMatrix);
    color = [0.569, 0.463, 0.329, 1];
     mMatrix = mat4.rotate(mMatrix, degToRad(tds2), [0.0, 0.0, 1.0]);
   mMatrix = mat4.translate(mMatrix, [0.05, -0.05, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.8,0.2, 1.0]);
            mMatrix = mat4.rotate(mMatrix, degToRad(tds1), [0.0, 0.0, 1.0]);

    drawTriangle(color, mMatrix);
     mMatrix = popMatrix(matrixStack);
 //m2
 let td=9;
 let td4=-3;
 mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
     mMatrix = mat4.translate(mMatrix, [-0.07, 0.2, 0.0]);
     
     pushMatrix(matrixStack, mMatrix);
     mMatrix = popMatrix(matrixStack);
    pushMatrix(matrixStack, mMatrix);
    color = [0.37, 0.267, 0.18, 1];
            mMatrix = mat4.rotate(mMatrix, degToRad(td4), [0.0, 0.0, 1.0]);

   mMatrix = mat4.translate(mMatrix, [-0.0, -0.055, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.99,0.3, 1.0]);
        mMatrix = mat4.rotate(mMatrix, degToRad(td), [0.0, 0.0, 1.0]);

   drawTriangle(color, mMatrix);
   mMatrix = popMatrix(matrixStack);
let td1=15;
let td2=-5;
   pushMatrix(matrixStack, mMatrix);
    color = [0.569, 0.463, 0.329, 1];
     mMatrix = mat4.rotate(mMatrix, degToRad(td2), [0.0, 0.0, 1.0]);
   mMatrix = mat4.translate(mMatrix, [0.05, -0.05, 0.0]);
    mMatrix = mat4.scale(mMatrix, [1.0,0.3, 1.0]);
            mMatrix = mat4.rotate(mMatrix, degToRad(td1), [0.0, 0.0, 1.0]);

    drawTriangle(color, mMatrix);
   mMatrix = popMatrix(matrixStack);
  mMatrix = popMatrix(matrixStack);   

}
function fan(){
// fan 2


pushMatrix(matrixStack, mMatrix);
mMatrix = mat4.translate(mMatrix, [0.55,-0.1, 0.0]);
pushMatrix(matrixStack, mMatrix);

// stand
color = [0.1725, 0.1725, 0.1725, 1];
mMatrix = mat4.translate(mMatrix, [0.0,-0.02, 0.0]);
// mMatrix = mat4.scale(mMatrix, [0.04, 0.7, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.03, 0.4, 1.0]);
drawSquare(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
// f1

degtt-=1.5;
color = [0.6627, 0.6588, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [0.0, 0.2, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(degtt), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.0, -0.1, 0.0]);
Matrix = mat4.scale(mMatrix, [0.06, 0.2, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

let ndf=90;
color = [0.6627, 0.6588, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [0.3, 0.2, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(ndf), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.0, 0.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.3, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(degtt), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.0, -0.1, 0.0]);

Matrix = mat4.scale(mMatrix, [0.06, 0.2, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);


let nd1f=180;
color = [0.6627, 0.6588, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [0.0, 0.5, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(nd1f), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.0, 0.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.3, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(degtt), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.0, -0.1, 0.0]);

Matrix = mat4.scale(mMatrix, [0.06, 0.2, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

let nd2f=270;
color = [0.6627, 0.6588, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [-0.3, 0.2, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(nd2f), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.0, 0.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.3, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(degtt), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.0, -0.1, 0.0]);

Matrix = mat4.scale(mMatrix, [0.06, 0.2, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

// fan tip 
color=[0.0,0.0,0.0,1];
mMatrix = mat4.translate(mMatrix, [0.0, 0.2, 0.0]);
Matrix = mat4.scale(mMatrix, [0.3, 0.3, 1.0]);
drawCircle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);

  // fan1

  pushMatrix(matrixStack, mMatrix);
mMatrix = mat4.translate(mMatrix, [0.7,-0.3, 0.0]);
pushMatrix(matrixStack, mMatrix);

// stand
color = [0.1725, 0.1725, 0.1725, 1];
mMatrix = mat4.translate(mMatrix, [0.0,-0.02, 0.0]);
 mMatrix = mat4.scale(mMatrix, [0.04, 0.7, 1.0]);
drawSquare(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
// f1

degtt-=1.5;
color = [0.6627, 0.6588, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [0.0, 0.3, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(degtt), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.0, -0.1, 0.0]);
Matrix = mat4.scale(mMatrix, [0.07, 0.29, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

let nd=90;
color = [0.6627, 0.6588, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [0.3, 0.3, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(nd), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.0, 0.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.3, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(degtt), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.0, -0.1, 0.0]);

Matrix = mat4.scale(mMatrix, [0.07, 0.29, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);


let nd1=180;
color = [0.6627, 0.6588, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [0.0, 0.6, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(nd1), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.0, 0.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.3, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(degtt), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.0, -0.1, 0.0]);

Matrix = mat4.scale(mMatrix, [0.07, 0.29, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

let nd2=270;
color = [0.6627, 0.6588, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [-0.3, 0.3, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(nd2), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.0, 0.0]);
mMatrix = mat4.translate(mMatrix, [0.0, 0.3, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(degtt), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.0, -0.1, 0.0]);

Matrix = mat4.scale(mMatrix, [0.07, 0.29, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

// fan tip 
color=[0.0,0.0,0.0,1];
mMatrix = mat4.translate(mMatrix, [0.0, 0.3, 0.0]);
Matrix = mat4.scale(mMatrix, [0.4, 0.4, 1.0]);
drawCircle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);




}
function boat(){
  
// boat 2

pushMatrix(matrixStack, mMatrix);
boatp1+=boatspeed1;
if(boatp1>0.85||boatp1<-0.99){
  boatspeed1=-boatspeed1;
}

mMatrix = mat4.translate(mMatrix, [boatp1, -0.07, 0.0]);
pushMatrix(matrixStack, mMatrix);

// stick
color = [0.0, 0.0, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [0.0, 0.1, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.01, 0.17, 1.0]);
drawSquare(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

// slant stick
let dhss=-28;
color = [0.0, 0.0, 0.0, 1];
mMatrix = mat4.rotate(mMatrix, degToRad(dhss), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.08, 0.06, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.005, 0.18, 1.0]);
drawSquare(color, mMatrix);
mMatrix = popMatrix(matrixStack);

// base
pushMatrix(matrixStack, mMatrix);
  color = [0.7725, 0.7725, 0.7225, 1];
  mMatrix = mat4.scale(mMatrix, [0.1, 0.05, 1.0]);
drawSquare(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
let db1=180;
mMatrix = mat4.translate(mMatrix, [0.05, 0.0, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.1, 0.05, 1.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(db1), [0.0, 0.0, 1.0]);

drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [-0.05, 0.0, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.1, 0.05, 1.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(db1), [0.0, 0.0, 1.0]);

drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);

pushMatrix(matrixStack, mMatrix);
// flag
color = [116/255, 43/255,167/255, 1];
let dt1=-90;
mMatrix = mat4.translate(mMatrix, [0.08, 0.12, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(dt1), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.1, 0.15, 1.0]);
drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);

// boat 1

pushMatrix(matrixStack, mMatrix);
boatp+=boatspeed;
if(boatp>0.85||boatp<-0.99){
  boatspeed=-boatspeed;
}

mMatrix = mat4.translate(mMatrix, [boatp, -0.2, 0.0]);
pushMatrix(matrixStack, mMatrix);

// stick
color = [0.0, 0.0, 0.0, 1];
mMatrix = mat4.translate(mMatrix, [0.0, 0.12, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.013, 0.27, 1.0]);
drawSquare(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

// slant stick
let dhs=-30;
color = [0.0, 0.0, 0.0, 1];
mMatrix = mat4.rotate(mMatrix, degToRad(dhs), [0.0, 0.0, 1.0]);
mMatrix = mat4.translate(mMatrix, [-0.12, 0.07, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.005, 0.25, 1.0]);
drawSquare(color, mMatrix);
mMatrix = popMatrix(matrixStack);

// base
pushMatrix(matrixStack, mMatrix);
  color = [0.7725, 0.7725, 0.7225, 1];
  mMatrix = mat4.scale(mMatrix, [0.15, 0.05, 1.0]);
drawSquare(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
let db=180;
mMatrix = mat4.translate(mMatrix, [0.078, 0.0, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.15, 0.05, 1.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(db), [0.0, 0.0, 1.0]);

drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [-0.078, 0.0, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.15, 0.05, 1.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(db), [0.0, 0.0, 1.0]);

drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);

pushMatrix(matrixStack, mMatrix);
// flag
color = [0.996, 0.0039, 0.0039, 1];
let dt=-90;
mMatrix = mat4.translate(mMatrix, [0.08, 0.15, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(dt), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.18, 0.15, 1.0]);
drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);

}
function stars(){
  //s1
blink+=sp;

if(blink>0.4||blink<-0.25){
  sp=-sp;
}
xd=blink*0.01;
xy=blink*0.04;


pushMatrix(matrixStack, mMatrix);
mMatrix = mat4.translate(mMatrix, [0.2, 0.9, 0.0]);

pushMatrix(matrixStack, mMatrix);
color=[1.0,1.0,1.0,1.0];

mMatrix = mat4.translate(mMatrix, [0.0,-0.001, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.024+xd, 0.06+xy, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
let rt1=-180;
mMatrix = mat4.translate(mMatrix, [0.0, -0.06, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt1), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.024+xd, 0.06+xy, 1.0]);
drawTriangle(color, mMatrix);


mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
let rt2=-90;
mMatrix = mat4.translate(mMatrix, [0.025, -0.03, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt2), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.024+xd, 0.06+xy, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
let rt3=90;
mMatrix = mat4.translate(mMatrix, [-0.025, -0.03, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(rt3), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.024+xd, 0.06+xy, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);

//s2

blink1+=sp1;

if(blink1>0.4||blink1<-0.25){
  sp1=-sp1;
}
xd1=blink1*0.01;
xy1=blink1*0.04;


pushMatrix(matrixStack, mMatrix);
mMatrix = mat4.translate(mMatrix, [-0.3, 0.7, 0.0]);

pushMatrix(matrixStack, mMatrix);
color=[1.0,1.0,1.0,1.0];

mMatrix = mat4.translate(mMatrix, [0.0,-0.01, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd1, 0.054+xy1, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [0.0, -0.05, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt1), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd1, 0.054+xy1, 1.0]);
drawTriangle(color, mMatrix);


mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [0.025, -0.03, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt2), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd1, 0.054+xy1, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [-0.025, -0.03, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(rt3), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd1, 0.054+xy1, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);

//s3

blink2+=sp2;

if(blink2>0.4||blink2<-0.25){
  sp2=-sp2;
}
xd2=blink2*0.01;
xy2=blink2*0.04;


pushMatrix(matrixStack, mMatrix);
mMatrix = mat4.translate(mMatrix, [-0.1, 0.6, 0.0]);

pushMatrix(matrixStack, mMatrix);
color=[1.0,1.0,1.0,1.0];

mMatrix = mat4.translate(mMatrix, [0.0,-0.012, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd2, 0.045+xy2, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [0.0, -0.047, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt1), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd2, 0.045+xy2, 1.0]);
drawTriangle(color, mMatrix);


mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [0.02, -0.03, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt2), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd2, 0.045+xy2, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [-0.02, -0.03, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(rt3), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd2, 0.045+xy2, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);

//s3

blink3+=sp3;

if(blink3>0.4||blink3<-0.25){
  sp3=-sp3;
}
xd3=blink3*0.01;
xy3=blink3*0.04;


pushMatrix(matrixStack, mMatrix);
mMatrix = mat4.translate(mMatrix, [0.4, 0.95, 0.0]);

pushMatrix(matrixStack, mMatrix);
color=[1.0,1.0,1.0,1.0];

mMatrix = mat4.translate(mMatrix, [0.0,-0.014, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd3, 0.04+xy3, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [0.0, -0.044, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt1), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd3, 0.04+xy3, 1.0]);
drawTriangle(color, mMatrix);


mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [0.019, -0.03, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt2), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd3, 0.04+xy3, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [-0.019, -0.03, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(rt3), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd3, 0.04+xy3, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);

//s4


blink4+=sp4;

if(blink4>0.4||blink4<-0.25){
  sp4=-sp4;
}
xd4=blink4*0.01;
xy4=blink4*0.04;


pushMatrix(matrixStack, mMatrix);
mMatrix = mat4.translate(mMatrix, [-0.2, 0.5, 0.0]);

pushMatrix(matrixStack, mMatrix);
color=[1.0,1.0,1.0,1.0];

mMatrix = mat4.translate(mMatrix, [0.0,-0.018, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd4, 0.03+xy4, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [0.0, -0.04, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt1), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd4, 0.03+xy4, 1.0]);
drawTriangle(color, mMatrix);


mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [0.012, -0.03, 0.0]);

mMatrix = mat4.rotate(mMatrix, degToRad(rt2), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd4, 0.03+xy4, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);

mMatrix = mat4.translate(mMatrix, [-0.012, -0.03, 0.0]);
mMatrix = mat4.rotate(mMatrix, degToRad(rt3), [0.0, 0.0, 1.0]);
mMatrix = mat4.scale(mMatrix, [0.02+xd4, 0.03+xy4, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);

}
function SweetHome(){
    pushMatrix(matrixStack, mMatrix);
  mMatrix = mat4.translate(mMatrix, [-0.68,-0.48, 0.0]);
  pushMatrix(matrixStack, mMatrix);
  mMatrix = mat4.scale(mMatrix, [0.3,0.2, 1.0]);
  color = [1.0,1.0,1.0, 1];
  drawSquare(color, mMatrix);
 mMatrix = popMatrix(matrixStack);
  pushMatrix(matrixStack, mMatrix);
   color = [223/225,168/225,0, 1];
   mMatrix = mat4.translate(mMatrix, [-0.09,0.03, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.05,0.05, 1.0]);
drawSquare(color, mMatrix);

 mMatrix = popMatrix(matrixStack);
  pushMatrix(matrixStack, mMatrix);
   color = [223/225,168/225,0, 1];
   mMatrix = mat4.translate(mMatrix, [0.09,0.03, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.05,0.05, 1.0]);
drawSquare(color, mMatrix);

mMatrix = popMatrix(matrixStack);
  pushMatrix(matrixStack, mMatrix);
   color = [223/225,168/225,0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0,-0.05, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.05,0.1, 1.0]);
drawSquare(color, mMatrix);

mMatrix = popMatrix(matrixStack);
  pushMatrix(matrixStack, mMatrix);
   color = [254/225,66/225,0, 1];
   mMatrix = mat4.translate(mMatrix, [0.0,0.14, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.2,0.14, 1.0]);
drawSquare(color, mMatrix);

mMatrix = popMatrix(matrixStack);
  pushMatrix(matrixStack, mMatrix);
   color = [254/225,66/225,0, 1];
   mMatrix = mat4.translate(mMatrix, [0.1,0.14, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.2,0.14, 1.0]);
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
  pushMatrix(matrixStack, mMatrix);
   color = [254/225,66/225,0, 1];
   mMatrix = mat4.translate(mMatrix, [-0.1,0.14, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.2,0.14, 1.0]);
drawTriangle(color, mMatrix);
mMatrix = popMatrix(matrixStack);
mMatrix = popMatrix(matrixStack);
}
function car(){
  // big circle
pushMatrix(matrixStack, mMatrix);
mMatrix = mat4.translate(mMatrix, [-0.65,-0.64, 0.0]);
pushMatrix(matrixStack, mMatrix);
 color = [0,68/255,168/255, 1];
 mMatrix = mat4.translate(mMatrix, [0.0,-0.01, 0.0]);
mMatrix = mat4.scale(mMatrix, [1.3,0.7, 1.0])
drawCircle(color, mMatrix);

// wheels
mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
color = [0,0,0, 1];
mMatrix = mat4.translate(mMatrix, [-0.09,-0.11, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.3,0.3, 1.0])
drawCircle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
color = [0,0,0, 1];
mMatrix = mat4.translate(mMatrix, [0.09,-0.11, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.3,0.3, 1.0])
drawCircle(color, mMatrix);



mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
color = [116/255,116/255,116/255, 1];
mMatrix = mat4.translate(mMatrix, [0.09,-0.11, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.2,0.2, 1.0])
drawCircle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
color = [116/255,116/255,116/255, 1];
mMatrix = mat4.translate(mMatrix, [-0.09,-0.11, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.2,0.2, 1.0])
drawCircle(color, mMatrix);

// main square

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
color = [0,116/255,224/255, 1];
mMatrix = mat4.translate(mMatrix, [0.0,-0.06, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.3,0.07, 1.0])
drawSquare(color, mMatrix);


mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
color = [0,116/255,224/255, 1];
mMatrix = mat4.translate(mMatrix, [0.15,-0.06, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.1,0.07, 1.0])
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
color = [0,116/255,224/255, 1];
mMatrix = mat4.translate(mMatrix, [-0.15,-0.06, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.1,0.07, 1.0])
drawTriangle(color, mMatrix);

mMatrix = popMatrix(matrixStack);
pushMatrix(matrixStack, mMatrix);
color = [1.0,1.0,1.0, 1];
mMatrix = mat4.translate(mMatrix, [0.0,0.001, 0.0]);
mMatrix = mat4.scale(mMatrix, [0.2,0.05, 1.0])
drawSquare(color, mMatrix);
mMatrix = popMatrix(matrixStack);

mMatrix = popMatrix(matrixStack);

}
function Bushesh(){
  //bushesh 1

 pushMatrix(matrixStack, mMatrix);
 mMatrix = mat4.translate(mMatrix, [0.88,-0.65, 0.0]);
  pushMatrix(matrixStack, mMatrix);
 color = [0,168/255,0, 1];
  mMatrix = mat4.scale(mMatrix, [0.7,0.7, 1.0]);
  drawCircle(color, mMatrix);
 mMatrix = popMatrix(matrixStack);
 color = [1/255,141/255,0, 1];
mMatrix = mat4.translate(mMatrix, [0.1,0.01, 0.0]);
 mMatrix = mat4.scale(mMatrix, [1.0,0.7, 1.0]);
  drawCircle(color, mMatrix);
 mMatrix = popMatrix(matrixStack);

// bushesh 2
  pushMatrix(matrixStack, mMatrix);
 mMatrix = mat4.translate(mMatrix, [-0.99,-0.5, 0.0]);
  pushMatrix(matrixStack, mMatrix);
 color = [0,168/255,0, 1];
  mMatrix = mat4.scale(mMatrix, [0.7,0.7, 1.0]);
  drawCircle(color, mMatrix);
 mMatrix = popMatrix(matrixStack);
 color = [1/255,141/255,0, 1];
mMatrix = mat4.translate(mMatrix, [0.1,0.01, 0.0]);
 mMatrix = mat4.scale(mMatrix, [1.0,0.7, 1.0]);
  drawCircle(color, mMatrix);
 mMatrix = popMatrix(matrixStack);

 // bushesh 3

 pushMatrix(matrixStack, mMatrix);
 mMatrix = mat4.translate(mMatrix, [-0.54,-0.5, 0.0]);
  pushMatrix(matrixStack, mMatrix);
 color = [0,168/255,0, 1];
  mMatrix = mat4.scale(mMatrix, [0.7,0.7, 1.0]);
  drawCircle(color, mMatrix);

 mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
    color = [1/255,91/255,0, 1];
     mMatrix = mat4.translate(mMatrix, [0.2,-0.0, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.7,0.7, 1.0]);
  drawCircle(color, mMatrix);


  mMatrix = popMatrix(matrixStack);
 color = [1/255,141/255,0, 1];
mMatrix = mat4.translate(mMatrix, [0.1,0.01, 0.0]);
 mMatrix = mat4.scale(mMatrix, [1.0,0.7, 1.0]);
  drawCircle(color, mMatrix);
 mMatrix = popMatrix(matrixStack);

 // bushesh 4
  pushMatrix(matrixStack, mMatrix);
 mMatrix = mat4.translate(mMatrix, [-0.4,-1.03, 0.0]);
  pushMatrix(matrixStack, mMatrix);
 color = [0,168/255,0, 1];
  mMatrix = mat4.scale(mMatrix, [0.8,0.8, 1.0]);
  drawCircle(color, mMatrix);

 mMatrix = popMatrix(matrixStack);
   pushMatrix(matrixStack, mMatrix);
    color = [1/255,91/255,0, 1];
     mMatrix = mat4.translate(mMatrix, [0.2,-0.0, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.8,0.8, 1.0]);
  drawCircle(color, mMatrix);


  mMatrix = popMatrix(matrixStack);
 color = [1/255,141/255,0, 1];
mMatrix = mat4.translate(mMatrix, [0.1,0.02, 0.0]);
 mMatrix = mat4.scale(mMatrix, [1.4,1.0, 1.0]);
  drawCircle(color, mMatrix);
 mMatrix = popMatrix(matrixStack);

}
let x=0;
let y=0; 
let startcounter=0;
let degt=0;
let degtt=0;
let degt1=0;
let boatspeed=0.003;
let boatp=-0.9;
let boatspeed1=0.003;
let boatp1=-0.7;
let xd=0;
let xy=0;
let sp=0.03;
let sp1=0.03;
let sp2=0.03;
let sp3=0.03;
let sp4=0.03;
let blink=0;
let blink1=0;
let blink2=0;
let blink3=0;
let blink4=0;
////////////////////////////////////////////////////////////////////////
function drawScene() {
  gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);

  // stop the current loop of animation
  if (animation) {
    window.cancelAnimationFrame(animation);
  }

  var animate = function () {
    gl.clearColor(1.0, 1.0, 1.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // initialize the model matrix to identity matrix
    mat4.identity(mMatrix);
    pushMatrix(matrixStack, mMatrix);
    color = [0, 0, 0, 1];
    mMatrix = mat4.translate(mMatrix, [-1.0, 1.0, 0.0]);
    mMatrix = mat4.scale(mMatrix, [29, 2., 1.0]);
    drawSquare(color, mMatrix);
    mMatrix = popMatrix(matrixStack);
    sun();
    
    cloud();
    
    // green floor
    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [-1.0, -0.5, 0.0]);
    mMatrix = mat4.scale(mMatrix, [29, 1.0, 1.0]);
    color = [0.2, 0.878, 0.455, 1];
    drawSquare(color, mMatrix);
    mMatrix = popMatrix(matrixStack);
    // dark green floor 

     let fd=50;
 pushMatrix(matrixStack, mMatrix);
 color = [91/255,168/255, 46/255, 1];
  mMatrix = mat4.translate(mMatrix, [0.1, -0.88, 0.0]);
  mMatrix = mat4.scale(mMatrix, [1.49, 2, 1.0]);
     mMatrix = mat4.rotate(mMatrix, degToRad(fd), [0.0, 0.0, 1.0]);
 drawTriangle(color, mMatrix);
 mMatrix = popMatrix(matrixStack);

    // river
    pushMatrix(matrixStack, mMatrix);
    color = [0, 0.39, 1.0, 1];
    mMatrix = mat4.translate(mMatrix, [-1.0, -0.16, 0.0]);
    mMatrix = mat4.scale(mMatrix, [29,-0.26, 1.0]);
    drawSquare(color, mMatrix);
     mMatrix = popMatrix(matrixStack);
      pushMatrix(matrixStack, mMatrix);
      color = [1.0, 1.0, 1.0, 1];
    mMatrix = mat4.translate(mMatrix, [0.69, -0.24, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.4,0.002, 1.0]);
     drawSquare(color, mMatrix);
    mMatrix = popMatrix(matrixStack);

     pushMatrix(matrixStack, mMatrix);
      color = [1.0, 1.0, 1.0, 1];
    mMatrix = mat4.translate(mMatrix, [-0.5, -0.21, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.4,0.002, 1.0]);
     drawSquare(color, mMatrix);
    mMatrix = popMatrix(matrixStack);

     pushMatrix(matrixStack, mMatrix);
      color = [1.0, 1.0, 1.0, 1];
    mMatrix = mat4.translate(mMatrix, [0.1, -0.1, 0.0]);
    mMatrix = mat4.scale(mMatrix, [0.4,0.002, 1.0]);
     drawSquare(color, mMatrix);
    mMatrix = popMatrix(matrixStack);

mountains()  ;

tree();

boat();

fan();



stars();
Bushesh();
SweetHome();
car();





    animation = window.requestAnimationFrame(animate);
  };

  animate();
}

// This is the entry point from the html
function webGLStart() {
  var canvas = document.getElementById("ass");
  initGL(canvas);
  
  shaderProgram = initShaders();
let btn1=document.querySelector("#butt1");
let btn2=document.querySelector("#butt2");
let btn3=document.querySelector("#butt3");
b=gl.TRIANGLES;
btn1.onclick=()=>{
      b=gl.POINTS;
}
btn2.onclick=()=>{
      b=gl.LINE_LOOP;
    }
btn3.onclick=()=>{
      b=gl.TRIANGLES;
    }
  //get locations of attributes declared in the vertex shader
  const aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");

  uMMatrixLocation = gl.getUniformLocation(shaderProgram, "uMMatrix");

  //enable the attribute arrays
  gl.enableVertexAttribArray(aPositionLocation);

  uColorLoc = gl.getUniformLocation(shaderProgram, "color");

  initSquareBuffer();
  initTriangleBuffer();
  initCircleBuffer();
  drawScene();
}
