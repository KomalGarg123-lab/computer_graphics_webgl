
var gl;
var canvas;
var matrixStack = [];

var yAngle = 0.0;
var xAngle = 0.0;

var prevMouseX = 0;
var prevMouseY = 0;
var aPositionLocation;
var uVMatrixLocation;
var uMMatrixLocation;
var uPMatrixLocation;
var uLMatrixLocation;

var animatescene =false;

var objVertexPositionBuffer;
var objVertexNormalBuffer;
var objVertexIndexBuffer;

var uDiffuseTermLocation;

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

var vMatrix = mat4.create(); // view matrix
var mMatrix = mat4.create(); // model matrix
var pMatrix = mat4.create(); //projection matrix
var lMatrix = mat4.create();
//
var uLightPosLocationmap;
var aPositionLocationmap;
var uMMatrixLocationmap;
var uPMatrixLocationmap;
var uVMatrixLocationmap;
var aNormalLocationmap;
var uDiffuseTermLocationmap;
var uColorLocationmap;
var uShadowLocationmap;
//
var l=0.0;
var eyePos = [0.0, 3.0, 4.0];
var uLightPos= [2.0+l, 2.0,5.0, 1.0] ;
var depthTextureSize = 4096; 
// Inpur JSON model file to load
input_JSON = "teapot.json";

////////////////////////////////////////////////////////////////////
const vertexShaderCode = `#version 300 es
in vec3 aPosition;

uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uVMatrix;
uniform mat4 uLMatrix;

void main() {
  mat4 projectionModelView;
  projectionModelView = uPMatrix * uLMatrix * uMMatrix;
  // calculate clip space position
  gl_Position = projectionModelView * vec4(aPosition, 1.0);
  gl_PointSize = 3.0;
}`;

const fragShaderCode = `#version 300 es
precision mediump float;

out vec4 fragColor;
uniform vec4 diffuseTerm;

void main() {
  fragColor = diffuseTerm;
}`;
const vertexShaderCodemap = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;

uniform mat4 uMMatrix;
uniform mat4 uVMatrix;
uniform mat4 uPMatrix;
uniform mat4 uLMatrix;


out vec4 ShadowTexCoord;
//

out vec4 fragpos;
out vec3 Normal;
out vec4 lp;
uniform vec4 uLightPos;
//
const mat4 textureTransformMat = 
  mat4(0.5, 0.0, 0.0, 0.0,
       0.0, 0.5, 0.0, 0.0,
       0.0, 0.0, 0.5, 0.0,
       0.5, 0.5, 0.5, 1.0);

void main() {

//
   mat4 modalv=uVMatrix*uMMatrix;
  fragpos=modalv*vec4(aPosition,1.0);
	 mat3 normalMatrix = mat3(uVMatrix);
   lp = uVMatrix*uLightPos;
  Normal = normalize(normalMatrix*aNormal);
//
    mat4 lightprojectionMat = textureTransformMat * uPMatrix * uLMatrix*uMMatrix;
    ShadowTexCoord = lightprojectionMat * vec4(aPosition, 1.0);
    gl_Position = uPMatrix * uVMatrix * uMMatrix * vec4(aPosition, 1.0);
}
`;

const fragShaderCodemap = `#version 300 es
precision mediump float;

// 
in vec4 fragpos;
in vec3 Normal;
in vec4 lp;
uniform vec4 objColor;
//
in vec4 ShadowTexCoord;

uniform sampler2D ShadowMap;
out vec4 fragColor;
float shadowFactor;
void main() {

//
    vec3 N=normalize(Normal);
    vec3 L=normalize((lp-fragpos).xyz);
    vec3 V=normalize(-fragpos.xyz);
    vec3 R=normalize(reflect(-L,N));
    float shininess=100.0; // alpha (larger = smaller highlight)
   float spec=pow(max(dot(V,R),0.0),shininess);
   float specstrength=0.5;
    vec3 specular=spec*vec3(1.0)*specstrength;
   float diff=max(dot(N,L),0.0);
   vec3 diffuse=diff*objColor.rgb;
   float ka=0.2; // ambient strength
   vec3 ambient = ka*objColor.rgb;
    
 // the main point calculation of shadow.  
 vec3 projectedTexcoord = ShadowTexCoord.xyz / ShadowTexCoord.w;
float closestDepth = texture(ShadowMap, projectedTexcoord.xy).r;
float currentDepth = projectedTexcoord.z;
float bias = -0.0002;
if (currentDepth + bias > closestDepth ) {
         shadowFactor = 0.3; 
    } else {
         shadowFactor = 1.0; 
    }
// till here.
  fragColor = vec4((diffuse+specular+ambient)*shadowFactor,1.0);
    
}
`;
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
function initShadersmap() {
  shaderProgrammap = gl.createProgram();

  var vertexShader = vertexShaderSetup(vertexShaderCodemap);
  var fragmentShader = fragmentShaderSetup(fragShaderCodemap);

  // attach the shaders
  gl.attachShader(shaderProgrammap, vertexShader);
  gl.attachShader(shaderProgrammap, fragmentShader);
  //link the shader program
  gl.linkProgram(shaderProgrammap);

  // check for compilation and linking status
  if (!gl.getProgramParameter(shaderProgrammap, gl.LINK_STATUS)) {
    console.log(gl.getShaderInfoLog(vertexShader));
    console.log(gl.getShaderInfoLog(fragmentShader));
  }

  //finally use the program.
  gl.useProgram(shaderProgrammap);

  return shaderProgrammap;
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

function pushMatrix(stack, m) {
  //necessary because javascript only does shallow push
  var copy = mat4.create(m);
  stack.push(copy);
}

function popMatrix(stack) {
  if (stack.length > 0) return stack.pop();
  else console.log("stack has no matrix to pop!");
}
function initDepthFBO() {
  depthTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, depthTexture);
  gl.texImage2D(
    gl.TEXTURE_2D, // target
    0, // mipmap level
    gl.DEPTH_COMPONENT24, // internal format
    depthTextureSize, // Width
    depthTextureSize, // Height
    0, // border
    gl.DEPTH_COMPONENT, // format
    gl.UNSIGNED_INT, // type
    null // data, currently empty
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  // Now create framebuffer and attach the depthTexture to it
  FBO = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, FBO);
  FBO.width = depthTextureSize;
  FBO.height = depthTextureSize;
  // attach depthTexture to the framebuffer FBO
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTexture,
    0
  );

  // check FBO status
  var FBOstatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (FBOstatus != gl.FRAMEBUFFER_COMPLETE)
    console.error("GL_FRAMEBUFFER_COMPLETE failed, CANNOT use FBO");
}
function initObject() {
  // XMLHttpRequest objects are used to interact with servers
  // It can be used to retrieve any type of data, not just XML.
  var request = new XMLHttpRequest();
  request.open("GET", input_JSON);
  // MIME: Multipurpose Internet Mail Extensions
  // It lets users exchange different kinds of data files
  request.overrideMimeType("application/json");
  request.onreadystatechange = function () {
    //request.readyState == 4 means operation is done
    if (request.readyState == 4) {
      processObject(JSON.parse(request.responseText));
    }
  };
  request.send();
}

function processObject(objData) {
  objVertexPositionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexPositionBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(objData.vertexPositions),
    gl.STATIC_DRAW
  );
  objVertexPositionBuffer.itemSize = 3;
  objVertexPositionBuffer.numItems = objData.vertexPositions.length / 3;

  objVertexIndexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, objVertexIndexBuffer);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint32Array(objData.indices),
    gl.STATIC_DRAW
  );
  objVertexIndexBuffer.itemSize = 1;
  objVertexIndexBuffer.numItems = objData.indices.length;
  
  objVertexNormalBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexNormalBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(objData.vertexNormals), gl.STATIC_DRAW);
  objVertexNormalBuffer.itemSize = 3;
  objVertexNormalBuffer.numItems = objData.vertexNormals.length / 3;

  drawScene();
}

function drawObject(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexPositionBuffer);
  gl.vertexAttribPointer(
    aPositionLocation,
    objVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, objVertexIndexBuffer);

  gl.uniform4fv(uDiffuseTermLocation, color);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
  gl.uniformMatrix4fv(uLMatrixLocation, false, lMatrix);

  gl.drawElements(
    gl.TRIANGLES,
    objVertexIndexBuffer.numItems,
    gl.UNSIGNED_INT,
    0
  );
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

  gl.uniform4fv(uDiffuseTermLocation, color);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
  gl.uniformMatrix4fv(uLMatrixLocation, false, lMatrix);


  gl.drawElements(gl.TRIANGLES, spIndexBuf.numItems, gl.UNSIGNED_INT, 0);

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

  gl.uniform4fv(uDiffuseTermLocation, color);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
  gl.uniformMatrix4fv(uLMatrixLocation, false, lMatrix);


  gl.drawElements(gl.TRIANGLES, indexBuf.numItems, gl.UNSIGNED_SHORT, 0);
}
function drawObjectmap(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexPositionBuffer);
  gl.vertexAttribPointer(
    aPositionLocationmap,
    objVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexNormalBuffer);
  gl.vertexAttribPointer(aNormalLocationmap, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, objVertexIndexBuffer);

  gl.uniform4fv(uColorLocationmap, color);
  gl.uniformMatrix4fv(uMMatrixLocationmap, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocationmap, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocationmap, false, pMatrix);
  gl.uniformMatrix4fv(uLMatrixLocationmap, false, lMatrix);

  gl.drawElements(
    gl.TRIANGLES,
    objVertexIndexBuffer.numItems,
    gl.UNSIGNED_INT,
    0
  );
}
function drawSpheremap(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
  gl.vertexAttribPointer(
    aPositionLocationmap,
    spBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf); 

  gl.vertexAttribPointer(aNormalLocationmap,spNormalBuf.itemSize,gl.FLOAT,false,0,0);


  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);

  gl.uniform4fv(uColorLocationmap, color);
  gl.uniformMatrix4fv(uMMatrixLocationmap, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocationmap, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocationmap, false, pMatrix);
  gl.uniformMatrix4fv(uLMatrixLocationmap, false, lMatrix);


  gl.drawElements(gl.TRIANGLES, spIndexBuf.numItems, gl.UNSIGNED_INT, 0);
}
function drawCubemap(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.vertexAttribPointer(aPositionLocationmap, buf.itemSize,gl.FLOAT,false,0,0);


  gl.bindBuffer(gl.ARRAY_BUFFER, cubeNormalBuf);

 gl.vertexAttribPointer(aNormalLocationmap,cubeNormalBuf.itemSize,gl.FLOAT,false,0,0);


gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf);

  gl.uniform4fv(uColorLocationmap, color);
  gl.uniformMatrix4fv(uMMatrixLocationmap, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocationmap, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocationmap, false, pMatrix);
  gl.uniformMatrix4fv(uLMatrixLocationmap, false, lMatrix);


  gl.drawElements(gl.TRIANGLES, indexBuf.numItems, gl.UNSIGNED_SHORT, 0);
}
function setupcheck(){
  const checkbox=document.getElementById("animate");
  checkbox.addEventListener("change", function() {
        animatescene = this.checked;
    });
}

function drawScene() {
      var animate = function () {
        if(animatescene){
          yAngle+=0.2;
          if(yAngle>=360){
            yAngle-=360;
          }
        }
        // pass 1
  gl.bindFramebuffer(gl.FRAMEBUFFER, FBO);
  gl.viewport(0, 0, depthTextureSize, depthTextureSize);
  gl.clearColor(0.0, 0.0, 0.0, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);

  shaderProgram = initShaders();
  gl.useProgram(shaderProgram);
  aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");
  aNormalLocation = gl.getAttribLocation(shaderProgram, "aNormal");
  uMMatrixLocation = gl.getUniformLocation(shaderProgram, "uMMatrix");
  uPMatrixLocation = gl.getUniformLocation(shaderProgram, "uPMatrix");
  uVMatrixLocation = gl.getUniformLocation(shaderProgram, "uVMatrix");
  uLMatrixLocation = gl.getUniformLocation(shaderProgram, "uLMatrix");
  uDiffuseTermLocation = gl.getUniformLocation(shaderProgram, "diffuseTerm");
  gl.enableVertexAttribArray(aPositionLocation);
  gl.enableVertexAttribArray(aNormalLocation);

  //set up the model matrix
  mat4.identity(mMatrix);

  // set up the view matrix, multiply into the modelview matrix
  mat4.identity(vMatrix);
  vMatrix = mat4.lookAt(eyePos, [0, 0, 0], [0, 1, 0], vMatrix);
  uLightPos[0] = l;
  // set up the light matrix
  mat4.identity(lMatrix);
  lMatrix = mat4.lookAt(uLightPos, [0, 0, 0], [0, 1, 0], lMatrix);

  //set up projection matrix
  mat4.identity(pMatrix);
  mat4.perspective(60, 1.0, 0.01, 1000, pMatrix);

  mMatrix = mat4.rotate(mMatrix, degToRad(xAngle), [1, 0, 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(yAngle), [0, 1, 0]);

  //draw teapot
  pushMatrix(matrixStack, mMatrix);
  color = [0.5, 1.0, 0.5, 1.0];
  mMatrix = mat4.translate(mMatrix, [-0.8, -0.57, -0.2]); 
  mMatrix = mat4.scale(mMatrix, [0.08, 0.08, 0.08]);
  drawObject(color);
  mMatrix = popMatrix(matrixStack);
  
  //draw cube
  pushMatrix(matrixStack, mMatrix);
  cubeColor = [0.5, 0.5, 0.5, 1.0];
  mMatrix = mat4.translate(mMatrix, [0.0, -1.2, 1.0]); 
    mMatrix = mat4.rotate(mMatrix, degToRad(90), [1, 0, 0]);
  mMatrix = mat4.scale(mMatrix, [5.0, 5.0, 0.0]); 
  drawCube(cubeColor);
  mMatrix = popMatrix(matrixStack);
  
  //draw sphere
  pushMatrix(matrixStack, mMatrix);
  sphereColor = [0.2, 0.2, 0.7, 1.0];
  mMatrix = mat4.translate(mMatrix, [0.8, -0.7, 1.5]); 
  mMatrix = mat4.scale(mMatrix, [0.5, 0.5, 0.5]); 
  drawSphere(sphereColor);
  mMatrix = popMatrix(matrixStack);

// pass 2

  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
  gl.clearColor(0.0, 0.0, 0.0, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);

  shaderProgrammap = initShadersmap();
  gl.useProgram(shaderProgrammap);

  aPositionLocationmap = gl.getAttribLocation(shaderProgrammap, "aPosition");
  aNormalLocationmap = gl.getAttribLocation(shaderProgrammap, "aNormal");
  uMMatrixLocationmap = gl.getUniformLocation(shaderProgrammap, "uMMatrix");
  uPMatrixLocationmap = gl.getUniformLocation(shaderProgrammap, "uPMatrix");
  uVMatrixLocationmap = gl.getUniformLocation(shaderProgrammap, "uVMatrix");
  uLMatrixLocationmap = gl.getUniformLocation(shaderProgrammap, "uLMatrix");
  uDiffuseTermLocationmap = gl.getUniformLocation(shaderProgrammap, "diffuseTerm");
  uColorLocationmap = gl.getUniformLocation(shaderProgrammap, "objColor");
  uLightPosLocationmap = gl.getUniformLocation(shaderProgrammap, "uLightPos");
  uShadowLocationmap = gl.getUniformLocation(shaderProgrammap, "ShadowMap");
  gl.enableVertexAttribArray(aPositionLocationmap);
  gl.enableVertexAttribArray(aNormalLocationmap);
  gl.uniform4fv(uLightPosLocationmap, uLightPos);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, depthTexture);
  gl.uniform1i(uShadowLocationmap, 0);
  //set up the model matrix
  mat4.identity(mMatrix);

  // set up the view matrix, multiply into the modelview matrix
  mat4.identity(vMatrix);
  vMatrix = mat4.lookAt(eyePos, [0, 0, 0], [0, 1, 0], vMatrix);

  mat4.identity(pMatrix);
  mat4.perspective(60, 1.0, 0.01, 1000, pMatrix);

 mMatrix = mat4.rotate(mMatrix, degToRad(xAngle), [1, 0, 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(yAngle), [0, 1, 0]);

  //draw teapot
  pushMatrix(matrixStack, mMatrix);
  color = [0.5, 1.0, 0.5, 1.0];
  mMatrix = mat4.translate(mMatrix, [-0.8, -0.57, -0.2]); 
  mMatrix = mat4.scale(mMatrix, [0.08, 0.08, 0.08]);
  drawObjectmap(color);
  mMatrix = popMatrix(matrixStack);
  
  //draw cube
  pushMatrix(matrixStack, mMatrix);
  cubeColor = [0.5, 0.5, 0.5, 1.0]; 
  mMatrix = mat4.translate(mMatrix, [0.0, -1.2, 1.0]); 
    mMatrix = mat4.rotate(mMatrix, degToRad(90), [1, 0, 0]);
  mMatrix = mat4.scale(mMatrix, [5.0, 5.0, 0.0]); 
  drawCubemap(cubeColor);
  mMatrix = popMatrix(matrixStack);
  
  //draw sphere
  pushMatrix(matrixStack, mMatrix);
  sphereColor = [28/255, 148/255, 1.0, 1.0]; 
  mMatrix = mat4.translate(mMatrix, [0.8, -0.7, 1.5]); 
  mMatrix = mat4.scale(mMatrix, [0.5, 0.5, 0.5]); 
  drawSpheremap(sphereColor);
  mMatrix = popMatrix(matrixStack);
  requestAnimationFrame(animate);
 };
    animate();

}

function onMouseDown(event) {
  document.addEventListener("mousemove", onMouseMove, false);
  document.addEventListener("mouseup", onMouseUp, false);
  document.addEventListener("mouseout", onMouseOut, false);

  if (
    event.layerX <= canvas.width &&
    event.layerX >= 0 &&
    event.layerY <= canvas.height &&
    event.layerY >= 0
  ) {
    prevMouseX = event.clientX;
    prevMouseY = canvas.height - event.clientY;
  }
}

function onMouseMove(event) {
  // make mouse interaction only within canvas
  if (
    event.layerX <= canvas.width &&
    event.layerX >= 0 &&
    event.layerY <= canvas.height &&
    event.layerY >= 0
  ) {
    var mouseX = event.clientX;
    var diffX = mouseX - prevMouseX;
    yAngle = yAngle + diffX / 5;
    prevMouseX = mouseX;

    var mouseY = canvas.height - event.clientY;
    var diffY = mouseY - prevMouseY;
    xAngle = xAngle - diffY / 5;
    prevMouseY = mouseY;

    drawScene();
  }
}

function onMouseUp(event) {
  document.removeEventListener("mousemove", onMouseMove, false);
  document.removeEventListener("mouseup", onMouseUp, false);
  document.removeEventListener("mouseout", onMouseOut, false);
}

function onMouseOut(event) {
  document.removeEventListener("mousemove", onMouseMove, false);
  document.removeEventListener("mouseup", onMouseUp, false);
  document.removeEventListener("mouseout", onMouseOut, false);
}
function setupSlider() {
  const lSlider = document.getElementById("lSlider");

  lSlider.addEventListener("input", function() {
    l = parseFloat(this.value);
  });
}
function webGLStart() {
  canvas = document.getElementById("retry");
  document.addEventListener("mousedown", onMouseDown, false);
  
  initGL(canvas);
    initObject();
  initCubeBuffer();
  initSphereBuffer();
  initDepthFBO();
   setupSlider(); 
   setupcheck();
}
