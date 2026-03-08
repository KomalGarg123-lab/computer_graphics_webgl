////////////////////////////////////////////////////////////////////////
// A WebGL program to show texture mapping on a sphere..

var gl;
var canvas;
var matrixStack = [];

// Camera control variables
var horizontalAngle = 0.0; // Horizontal angle for camera rotation around Y-axis

// Object rotation variables (for scene objects, separate from camera)
var zAngle = 0.0;
var yAngle = 0.0;
var aPositionLocation;
var aTexCoordLocation;
var uVMatrixLocation;
var uMMatrixLocation;
var uPMatrixLocation;


var aNormalLocation;
var uNormalMatrixLocation;
var uLightPosLocation;
var uColorLocation;

var vMatrix = mat4.create(); // view matrix
var mMatrix = mat4.create(); // model matrix
var pMatrix = mat4.create(); //projection matrix

var buf;
var indexBuf;
var cubeNormalBuf;
var cbtexbuf;
var spBuf;
var spIndexBuf;
var spNormalBuf;
var spTexBuf;

var spVerts = [];
var spIndicies = [];
var spNormals = [];
var spTexCoords = [];

var uTextureLocation;
var sampleTexture;
var textureFile = "earthmap.jpg";
var sampleTexture1;
var textureFile1 = "wood_texture.jpg";
var sampleTexturefence;
var textureFilefence = "fence_alpha.png";


var sampleTextureface1;
var textureFileface1 = "posx.png";
var sampleTextureface2;
var textureFileface2 = "posy.png";
var sampleTextureface3;
var textureFileface3 = "posz.png";
var sampleTextureface4;
var textureFileface4 = "negx.png";
var sampleTextureface5;
var textureFileface5 = "negy.png";
var sampleTextureface6;
var textureFileface6 = "negz.png";

var eyePos = [0.0, 1.0, 3.0]; // camera/eye position
var col = [1.0, 1.0, 1.0,1.0];
var uLightPos= [0.0, 2.0, 3.0,1.0];
var xCam = 0;
var yCam = 0;
var zCam = 0;
color=[];

//
var aPositionLocationr;
var uVMatrixLocationr;
var uMMatrixLocationr;
var uPMatrixLocationr;

var uLightPosLocationr;
var uColorLocationr;
var objVertexPositionBuffer;
var objVertexNormalBuffer;
var objVertexIndexBuffer;
var uDiffuseTermLocationr;
var umaplocr;
var cubeMapTexture;
input_JSON = "teapot.json";
//
//
var uVMatrixLocationre;
var uMMatrixLocationre;
var uPMatrixLocationre;

var uLightPosLocationre;
var uColorLocationre;
var aPositionLocationre;
var uDiffuseTermLocationre;
var umaplocre;
var ufLocation;
//
//////////////////////////////////////////////////////////////////////////
const vertexShaderCode = `#version 300 es
in vec3 aPosition; // positions of sphere in 3d
in vec2 aTexCoords; // positions of sphere in 2d

uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uVMatrix;

out vec2 fragTexCoord;

//
in vec3 aNormal;
out vec4 fragpos;
out vec3 Normal;
out vec4 lp;
uniform vec4 uLightPos;

//

void main() {

//
   mat4 modalv=uVMatrix*uMMatrix;
  fragpos=modalv*vec4(aPosition,1.0);
	 mat3 normalMatrix=transpose(inverse(mat3(uVMatrix*uMMatrix))); 
   lp=uVMatrix*uLightPos;
  Normal=normalize((normalMatrix)*aNormal);
//
  mat4 projectionModelView;
	projectionModelView=uPMatrix*uVMatrix*uMMatrix;

  // pass texture coordinate to frag shader
  fragTexCoord = aTexCoords;

  // calcuie clip space position
  gl_Position =  projectionModelView * vec4(aPosition,1.0);
}`;

const fragShaderCode = `#version 300 es
precision highp float;
uniform int flag;
// 
  in vec4 fragpos;
in vec3 Normal;
in vec4 lp;

uniform vec4 objColor;

//
out vec4 fragColor;
in vec2 fragTexCoord; // positions of sphere in 2d
uniform sampler2D imageTexture; // has photo we uploaded 

void main() {
//
    vec3 N=normalize(Normal);
    vec3 L=normalize((lp-fragpos).xyz);
    vec3 V=normalize(-fragpos.xyz);
    vec3 R=normalize(reflect(-L,N));
    float shininess=70.0; // alpha (larger = smaller highlight)
   float spec=pow(max(dot(V,R),0.0),shininess);
   float specstrength=5.5;
    vec3 specular=spec*vec3(1.0)*specstrength;
   float diff=max(dot(N,L),0.0);
   vec3 diffuse=diff*objColor.rgb;
   float ka=0.9; // ambient strength
   vec3 ambient = ka*objColor.rgb;
//
  
  //look up texture color
  
  vec4 textureColor =  texture(imageTexture, fragTexCoord); 
   if(textureColor.a <= 0.01){
      discard;}
   else{
      if(flag==0){
    fragColor = vec4(textureColor.rgb,1.0);
     }
    else{
      fragColor = vec4((diffuse+specular+ambient)*textureColor.rgb,1.0);
    }
      }

}`;
//
const vertexShaderCodereflect = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;

uniform mat4 uMMatrix;
uniform mat4 uVMatrix;
uniform mat4 uPMatrix;

//

out vec4 fragpos;
out vec3 Normal;
out vec4 lp;
uniform vec4 uLightPos;

//

out vec3 vWorldPos;
out vec3 vWorldNormal;

void main() {

//
   mat4 modalv=uVMatrix*uMMatrix;
  fragpos=modalv*vec4(aPosition,1.0);
	 mat3 normalMatrix=transpose(inverse(mat3(uVMatrix*uMMatrix))); 
   lp=uVMatrix*uLightPos;
  Normal=normalize((normalMatrix)*aNormal);
//

    vec4 worldPos = uMMatrix * vec4(aPosition, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = transpose(inverse(mat3(uMMatrix))) * aNormal;
    gl_Position = uPMatrix * uVMatrix * worldPos;
}
`;

const fragShaderCodereflect = `#version 300 es
precision mediump float;

// 
in vec4 fragpos;
in vec3 Normal;
in vec4 lp;
uniform vec4 objColor;
//

in vec3 vWorldPos;
in vec3 vWorldNormal;
uniform samplerCube cubeMap;
uniform vec3 uEyePos;

out vec4 fragColor;

void main() {

//
    vec3 N=normalize(Normal);
    vec3 L=normalize((lp-fragpos).xyz);
    vec3 V=normalize(-fragpos.xyz);
    vec3 R=normalize(reflect(-L,N));
    float shininess=70.0; // alpha (larger = smaller highlight)
   float spec=pow(max(dot(V,R),0.0),shininess);
   float specstrength=5.5;
    vec3 specular=spec*vec3(1.0)*specstrength;
   float diff=max(dot(N,L),0.0);
   vec3 diffuse=diff*objColor.rgb;
   float ka=0.9; // ambient strength
   vec3 ambient = ka*objColor.rgb;
//
    vec3 I = normalize(uEyePos - vWorldPos);
    vec3 Re = reflect(I, normalize(vWorldNormal));
    vec4 textureColor =  texture(cubeMap, Re); 
  fragColor = vec4((diffuse+specular+ambient)*textureColor.rgb,1.0);
    
}
`;
const vertexShaderCoderefract = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;

uniform mat4 uMMatrix;
uniform mat4 uVMatrix;
uniform mat4 uPMatrix;

//

out vec4 fragpos;
out vec3 Normal;
out vec4 lp;
uniform vec4 uLightPos;

//

out vec3 vWorldPos;
out vec3 vWorldNormal;

void main() {

//
   mat4 modalv=uVMatrix*uMMatrix;
  fragpos=modalv*vec4(aPosition,1.0);
	 mat3 normalMatrix=transpose(inverse(mat3(uVMatrix*uMMatrix))); 
   lp=uVMatrix*uLightPos;
  Normal=normalize((normalMatrix)*aNormal);
//

    vec4 worldPos = uMMatrix * vec4(aPosition, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = transpose(inverse(mat3(uMMatrix))) * aNormal;
    gl_Position = uPMatrix * uVMatrix * worldPos;
}
`;

const fragShaderCoderefract = `#version 300 es
precision mediump float;

// 
in vec4 fragpos;
in vec3 Normal;
in vec4 lp;
uniform vec4 objColor;
//

in vec3 vWorldPos;
in vec3 vWorldNormal;
uniform samplerCube cubeMap;
uniform vec3 uEyePos;

out vec4 fragColor;

void main() {

//
    vec3 I = -normalize(vWorldPos - uEyePos);
    vec3 Re = refract(I, normalize(vWorldNormal),0.99);
    vec4 textureColor =  texture(cubeMap, Re); 
  fragColor = vec4(textureColor.rgb,1.0);
    
}
`;
//
function pushMatrix(stack, m) {
  //necessary because javascript only does shallow push
  var copy = mat4.create(m);
  stack.push(copy);
}

function popMatrix(stack) {
  if (stack.length > 0) return stack.pop();
  else console.log("stack has no matrix to pop!");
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

  // check for compiiion and linking status
  if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    console.log(gl.getShaderInfoLog(vertexShader));
    console.log(gl.getShaderInfoLog(fragmentShader));
  }

  //finally use the program.
  gl.useProgram(shaderProgram);

  return shaderProgram;
}
//
function initShadersreflect() {
  shaderProgramr = gl.createProgram();

  var vertexShader = vertexShaderSetup(vertexShaderCodereflect);
  var fragmentShader = fragmentShaderSetup(fragShaderCodereflect);

  // attach the shaders
  gl.attachShader(shaderProgramr, vertexShader);
  gl.attachShader(shaderProgramr, fragmentShader);
  //link the shader program
  gl.linkProgram(shaderProgramr);

  // check for compilation and linking status
  if (!gl.getProgramParameter(shaderProgramr, gl.LINK_STATUS)) {
    console.log(gl.getShaderInfoLog(vertexShader));
    console.log(gl.getShaderInfoLog(fragmentShader));
  }

  //finally use the program.
  gl.useProgram(shaderProgramr);

  return shaderProgramr;
}
function initShadersrefract() {
  shaderProgramre = gl.createProgram();

  var vertexShader = vertexShaderSetup(vertexShaderCoderefract);
  var fragmentShader = fragmentShaderSetup(fragShaderCoderefract);

  // attach the shaders
  gl.attachShader(shaderProgramre, vertexShader);
  gl.attachShader(shaderProgramre, fragmentShader);
  //link the shader program
  gl.linkProgram(shaderProgramre);

  // check for compilation and linking status
  if (!gl.getProgramParameter(shaderProgramre, gl.LINK_STATUS)) {
    console.log(gl.getShaderInfoLog(vertexShader));
    console.log(gl.getShaderInfoLog(fragmentShader));
  }

  //finally use the program.
  gl.useProgram(shaderProgramre);

  return shaderProgramre;
}

//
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
//
function initCubeMap() {

    const faceInfos = [
    { target: gl.TEXTURE_CUBE_MAP_POSITIVE_X, url: 'posx.png' },
    { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_X, url: 'negx.png' },
    { target: gl.TEXTURE_CUBE_MAP_POSITIVE_Y, url: 'negy.png' },
    { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Y, url: 'posy.png' },
    { target: gl.TEXTURE_CUBE_MAP_POSITIVE_Z, url: 'posz.png' },
    { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Z, url: 'negz.png' },
  ];

  cubeMapTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubeMapTexture);
 

  faceInfos.forEach((faceInfo) => {
    const { target, url } = faceInfo;

    const level = 0;
    const internalFormat = gl.RGBA;
    const width = 512;
    const height = 512;
    const format = gl.RGBA;
    const type = gl.UNSIGNED_BYTE;

    gl.texImage2D(target, level, internalFormat, width, height, 0, format, type, null);

    const image = new Image();
     image.src = url;
    image.onload = function () {
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubeMapTexture);
      gl.texImage2D(target, level, internalFormat, format, type, image);
      gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
      drawScene();
    };
   
  });
  gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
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
    aPositionLocationr,
    objVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexNormalBuffer);
gl.vertexAttribPointer(aNormalLocationr, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, objVertexIndexBuffer);
 gl.uniform4fv(uColorLocationr, color);

  gl.uniformMatrix4fv(uMMatrixLocationr, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocationr, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocationr, false, pMatrix);
  gl.uniform4fv(uDiffuseTermLocationr, color);
  gl.uniform3fv(uEyePosLocationr, eyePos);

// Bind cube map
gl.activeTexture(gl.TEXTURE0);
gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubeMapTexture);
gl.uniform1i(umaplocr, 0);

  gl.drawElements(
    gl.TRIANGLES,
    objVertexIndexBuffer.numItems,
    gl.UNSIGNED_INT,
    0
  );
}
//
// New sphere initialization function
function initSphere(nslices, nstacks, radius) {
  for (var i = 0; i <= nslices; i++) {
    var angle = (i * Math.PI) / nslices;
    var comp1 = Math.sin(angle);
    var comp2 = Math.cos(angle);

    for (var j = 0; j <= nstacks; j++) {
      var phi = (j * 2 * Math.PI) / nstacks;
      var comp3 = Math.sin(phi);
      var comp4 = Math.cos(phi);

      var xcood = comp4 * comp1;
      var ycoord = comp2;
      var zcoord = comp3 * comp1;
      var utex = 1 - j / nstacks;
      var vtex = 1 - i / nslices;

      spVerts.push(radius * xcood, radius * ycoord, radius * zcoord);
      spNormals.push(xcood, ycoord, zcoord);
      spTexCoords.push(utex, vtex);
    }
  }

  // now compute the indices here
  for (var i = 0; i < nslices; i++) {
    for (var j = 0; j < nstacks; j++) {
      var id1 = i * (nstacks + 1) + j;
      var id2 = id1 + nstacks + 1;

      spIndicies.push(id1, id2, id1 + 1);
      spIndicies.push(id2, id2 + 1, id1 + 1);
    }
  }
}

function initSphereBuffer() {
  var nslices = 50;
  var nstacks = 50;
  var radius = 1.0;

  initSphere(nslices, nstacks, radius);

  // buffer for vertices
  spBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spVerts), gl.STATIC_DRAW);
  spBuf.itemSize = 3;
  spBuf.numItems = spVerts.length / 3;

  // buffer for indices
  spIndexBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint32Array(spIndicies),
    gl.STATIC_DRAW
  );
  spIndexBuf.itemsize = 1;
  spIndexBuf.numItems = spIndicies.length;

  // buffer for normals
  spNormalBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spNormals), gl.STATIC_DRAW);
  spNormalBuf.itemSize = 3;
  spNormalBuf.numItems = spNormals.length / 3;

  // buffer for texture coordinates
  spTexBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, spTexBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spTexCoords), gl.STATIC_DRAW);
  spTexBuf.itemSize = 2;
  spTexBuf.numItems = spTexCoords.length / 2;
}

function drawSphere(color,sampleTexture,flag) {
  gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
  gl.vertexAttribPointer(
    aPositionLocation,
    spBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  gl.bindBuffer(gl.ARRAY_BUFFER, spTexBuf);
  gl.vertexAttribPointer(
    aTexCoordLocation,
    spTexBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

//
  gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf); 
  gl.vertexAttribPointer(aNormalLocation,spNormalBuf.itemSize,gl.FLOAT,false,0,0);
  gl.uniform4fv(uColorLocation, color);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);
//
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);

  // for texture binding
  gl.activeTexture(gl.TEXTURE0); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_2D, sampleTexture); // bind the texture object to the texture unit
  gl.uniform1i(uTextureLocation, 0); // pass the texture unit to the shader
  gl.uniform1i(ufLocation, flag);

  gl.drawElements(gl.TRIANGLES, spIndexBuf.numItems, gl.UNSIGNED_INT, 0);
}
//
function drawSpherereflect(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
  gl.vertexAttribPointer(
    aPositionLocationr,
    spBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf); 

  gl.vertexAttribPointer(aNormalLocationr,spNormalBuf.itemSize,gl.FLOAT,false,0,0);


  // draw elementary arrays - triangle indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);

  gl.uniform4fv(uColorLocationr, color);
  gl.uniformMatrix4fv(uMMatrixLocationr, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocationr, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocationr, false, pMatrix);

  gl.uniform4fv(uDiffuseTermLocationr, color);
  gl.uniform3fv(uEyePosLocationr, eyePos);

// Bind cube map
gl.activeTexture(gl.TEXTURE0);
gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubeMapTexture);
gl.uniform1i(umaplocr, 0);


  gl.drawElements(gl.TRIANGLES, spIndexBuf.numItems, gl.UNSIGNED_INT, 0);
  //gl.drawArrays(gl.LINE_STRIP, 0, buf.numItems); // show lines
  //gl.drawArrays(gl.POINTS, 0, buf.numItems); // show points
}
//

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
var cbTexCoords = [
  // Front face
  0.0, 0.0,
  1.0, 0.0,
  1.0, 1.0,
  0.0, 1.0,
  // Back face
  1.0, 0.0,
  0.0, 0.0,
  0.0, 1.0,
  1.0, 1.0,
  // Top face
  0.0, 1.0,
  0.0, 0.0,
  1.0, 0.0,
  1.0, 1.0,
  // Bottom face
  1.0, 1.0,
  1.0, 0.0,
  0.0, 0.0,
  0.0, 1.0,
  // Right face
  1.0, 0.0,
  1.0, 1.0,
  0.0, 1.0,
  0.0, 0.0,
  // Left face
  0.0, 0.0,
  1.0, 0.0,
  1.0, 1.0,
  0.0, 1.0
];
  cbtexbuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cbtexbuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cbTexCoords), gl.STATIC_DRAW);
  cbtexbuf.itemSize = 2;
  cbtexbuf.numItems = cbTexCoords.length / 2;
}
function drawCube(color,sampleTexture,f) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.vertexAttribPointer(aPositionLocation, buf.itemSize,gl.FLOAT,false,0,0);


  // draw elementary arrays - triangle indices
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeNormalBuf);

 gl.vertexAttribPointer(aNormalLocation,cubeNormalBuf.itemSize,gl.FLOAT,false,0,0);


gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf);
gl.bindBuffer(gl.ARRAY_BUFFER, cbtexbuf);
  gl.vertexAttribPointer(
    aTexCoordLocation,
    cbtexbuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );
  gl.uniform4fv(uColorLocation, color);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);

  gl.activeTexture(gl.TEXTURE0); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_2D, sampleTexture); // bind the texture object to the texture unit
  gl.uniform1i(uTextureLocation, 0); // pass the texture unit to the shader
  gl.uniform1i(ufLocation, f);
  gl.drawElements(gl.TRIANGLES, indexBuf.numItems, gl.UNSIGNED_SHORT, 0);
  //gl.drawArrays(gl.LINE_STRIP, 0, buf.numItems); // show lines
  //gl.drawArrays(gl.POINTS, 0, buf.numItems); // show points
}
function drawCuberefract(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.vertexAttribPointer(aPositionLocationre, buf.itemSize,gl.FLOAT,false,0,0);


  // draw elementary arrays - triangle indices
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeNormalBuf);

 gl.vertexAttribPointer(aNormalLocationre,cubeNormalBuf.itemSize,gl.FLOAT,false,0,0);


gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf);

  gl.uniform4fv(uColorLocationre, color);
  gl.uniformMatrix4fv(uMMatrixLocationre, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocationre, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocationre, false, pMatrix);

   gl.uniform4fv(uDiffuseTermLocationre, color);
  gl.uniform3fv(uEyePosLocationre, eyePos);

// Bind cube map
gl.activeTexture(gl.TEXTURE0);
gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubeMapTexture);
 gl.uniform1i(umaplocre, 0);


  gl.drawElements(gl.TRIANGLES, indexBuf.numItems, gl.UNSIGNED_SHORT, 0);
  //gl.drawArrays(gl.LINE_STRIP, 0, buf.numItems); // show lines
  //gl.drawArrays(gl.POINTS, 0, buf.numItems); // show points
}

function initTextures(textureFile) {
  var tex = gl.createTexture();
  tex.image = new Image();
  tex.image.src = textureFile;
  tex.image.onload = function () {
    handleTextureLoaded(tex);
  };
  return tex;
}

function handleTextureLoaded(texture) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); // use it to flip Y if needed
  gl.texImage2D(
    gl.TEXTURE_2D, // 2D texture
    0, // mipmap level
    gl.RGBA, // internal format
    gl.RGBA, // format
    gl.UNSIGNED_BYTE, // type of data
    texture.image // array or <img>
  );

  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  );

  drawScene();
}

//////////////////////////////////////////////////////////////////////
//The main drawing routine
function drawScene() {
    var animate = function () {
  gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
  gl.clearColor(0.8, 0.8, 0.8, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);

  var time=Date.now()*0.0001;
  zAngle=-time*2;
  horizontalAngle=-time*2;
  var radius = Math.sqrt(eyePos[0] * eyePos[0] + eyePos[2] * eyePos[2]); // Distance from origin in XZ plane
  var currentY = eyePos[1];
  eyePos[0] = radius * Math.sin(horizontalAngle);
  eyePos[2] = radius * Math.cos(horizontalAngle);
  eyePos[1] = currentY;

  shaderProgram = initShaders();
  gl.useProgram(shaderProgram);
  //get locations of attributes declared in the vertex shader
  aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");
  aTexCoordLocation = gl.getAttribLocation(shaderProgram, "aTexCoords");
  uMMatrixLocation = gl.getUniformLocation(shaderProgram, "uMMatrix");
  uPMatrixLocation = gl.getUniformLocation(shaderProgram, "uPMatrix");
  uVMatrixLocation = gl.getUniformLocation(shaderProgram, "uVMatrix");
  ufLocation=gl.getUniformLocation(shaderProgram, "flag");
  //texture location in shader
  uTextureLocation = gl.getUniformLocation(shaderProgram, "imageTexture");
//
  aNormalLocation = gl.getAttribLocation(shaderProgram, "aNormal");
  uColorLocation = gl.getUniformLocation(shaderProgram, "objColor");
  uLightPosLocation = gl.getUniformLocation(shaderProgram, "uLightPos");
  gl.uniform4fv(uLightPosLocation,uLightPos); // light position 
  gl.enableVertexAttribArray(aNormalLocation);
//
  //enable the attribute arrays
  gl.enableVertexAttribArray(aPositionLocation);
  gl.enableVertexAttribArray(aTexCoordLocation);
  //set up the model matrix
  mat4.identity(mMatrix);

  // set up the view matrix, multiply into the modelview matrix
  mat4.identity(vMatrix);
  vMatrix = mat4.lookAt(eyePos, [xCam, yCam, zCam], [0, 1, 0], vMatrix);

  //set up projection matrix
  mat4.identity(pMatrix);
  mat4.perspective(60, 1.0, 0.01, 1000, pMatrix);

// skybox
// +x 
  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [5.0, 0.0, 0.0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(-90), [0, 1, 0]);
  mMatrix = mat4.scale(mMatrix, [10.1, 10.1, 0.0]);
  drawCube(color,sampleTextureface6);
  mMatrix = popMatrix(matrixStack);
// -x
pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [-5.0, 0.0, 0.0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(90), [0, 1, 0]);
  mMatrix = mat4.scale(mMatrix, [10.1, 10.1, 0.0]);
  drawCube(color,sampleTextureface3);
  mMatrix = popMatrix(matrixStack);
// +y
pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [0.0, 5.0, 0.0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(-90), [1, 0, 0]);
  mMatrix = mat4.scale(mMatrix, [10.1, 10.1, 0.0]);
  drawCube(color,sampleTextureface2);
  mMatrix = popMatrix(matrixStack);

// -y
pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [0.0, -5.0, 0.0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(90), [1, 0, 0]);
  mMatrix = mat4.scale(mMatrix, [10.1, 10.1, 0.0]);
  drawCube(color,sampleTextureface5);
  mMatrix = popMatrix(matrixStack);

// +z
pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [0.0, 0.0, 5.0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(180), [0, 1, 0]);
  mMatrix = mat4.scale(mMatrix, [10.1, 10.1, 0.0]);
  drawCube(color,sampleTextureface4);
  mMatrix = popMatrix(matrixStack);

//-z 
pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [0.0, 0.0, -5.0]);
  mMatrix = mat4.scale(mMatrix, [10.1, 10.1, 0.0]);
  drawCube(color,sampleTextureface1);
  mMatrix = popMatrix(matrixStack);

    pushMatrix(matrixStack, mMatrix);
  // Global rotation for scene objects (separate from camera movement)
  mMatrix = mat4.rotate(mMatrix, degToRad(zAngle), [0, 1, 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(yAngle), [1, 0, 0]);
  mMatrix = mat4.translate(mMatrix, [0.0,0.0, 0.0]);
  mMatrix = mat4.scale(mMatrix, [1.2, 1.2, 1.2]);
 // legs of table 
  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [-1.0, -0.6, 0.5]);
  mMatrix = mat4.scale(mMatrix, [0.2, -1.2, 0.1]);
  drawCube(color,sampleTexture1);
  mMatrix = popMatrix(matrixStack);

  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [-1.0, -0.6, -0.5]);
  mMatrix = mat4.scale(mMatrix, [0.2, -1.2, 0.1]);
  drawCube(color,sampleTexture1);
  mMatrix = popMatrix(matrixStack);

  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [1.0, -0.6, 0.5]);
  mMatrix = mat4.scale(mMatrix, [0.2, -1.2, 0.1]);
  drawCube(color,sampleTexture1);
  mMatrix = popMatrix(matrixStack);

  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [1.0, -0.6, -0.5]);
  mMatrix = mat4.scale(mMatrix, [0.2, -1.2, 0.1]);
  drawCube(color,sampleTexture1);
  mMatrix = popMatrix(matrixStack);

// top of table
  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
   mMatrix = mat4.rotate(mMatrix, degToRad(-90), [1, 0, 0]);
  mMatrix = mat4.scale(mMatrix, [1.7, 1.2, 0.1]);
  drawSphere(color,sampleTexture1);
  mMatrix = popMatrix(matrixStack);

  // globe on table
  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [0.0, 0.35, 0.8]);
  mMatrix = mat4.scale(mMatrix, [0.3, 0.3, 0.3]);
  drawSphere(color,sampleTexture,1);
  mMatrix = popMatrix(matrixStack);
   
// fencing 
  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [0.87, 0.38, 0.3]);
  mMatrix = mat4.scale(mMatrix, [0.5, 0.5, 0.5]);
  drawCube(color,sampleTexturefence);
  mMatrix = popMatrix(matrixStack);
  mMatrix = popMatrix(matrixStack);

 // reflection 
 shaderProgramr = initShadersreflect();
  gl.useProgram(shaderProgramr);
  //get locations of attributes declared in the vertex shader
  aPositionLocationr = gl.getAttribLocation(shaderProgramr, "aPosition");
  uMMatrixLocationr = gl.getUniformLocation(shaderProgramr, "uMMatrix");
  uPMatrixLocationr = gl.getUniformLocation(shaderProgramr, "uPMatrix");
  uVMatrixLocationr = gl.getUniformLocation(shaderProgramr, "uVMatrix");
  aNormalLocationr = gl.getAttribLocation(shaderProgramr, "aNormal");
  uEyePosLocationr = gl.getUniformLocation(shaderProgramr, "uEyePos");
  uDiffuseTermLocationr = gl.getUniformLocation(shaderProgramr, "diffuseTerm");

//
 uColorLocationr = gl.getUniformLocation(shaderProgramr, "objColor");
  uLightPosLocationr = gl.getUniformLocation(shaderProgramr, "uLightPos");
  umaplocr=gl.getUniformLocation(shaderProgramr, "cubeMap");
  gl.uniform4fv(uLightPosLocationr,uLightPos);
//
gl.enableVertexAttribArray(aNormalLocationr);
  //enable the attribute arrays
  gl.enableVertexAttribArray(aPositionLocationr); 

  mat4.identity(mMatrix);

  // set up the view matrix, multiply into the modelview matrix
  mat4.identity(vMatrix);
  vMatrix = mat4.lookAt(eyePos, [0, 0, 0], [0, 1, 0], vMatrix);

  //set up projection matrix
  mat4.identity(pMatrix);
  mat4.perspective(60, 1.0, 0.01, 1000, pMatrix);

  mMatrix = mat4.rotate(mMatrix, degToRad(yAngle), [1, 0, 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(zAngle), [0, 1, 0]);

  //draw teapot
  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 1.0, 1.0];
  mMatrix = mat4.translate(mMatrix, [-0.2, 0.5, 0.0]);
  mMatrix = mat4.scale(mMatrix, [0.05, 0.05, 0.05]);
  drawObject(color);

  mMatrix = popMatrix(matrixStack);
  pushMatrix(matrixStack, mMatrix);
  
  color = [0.5, 0.5, 0.7, 1.0];
  mMatrix = mat4.translate(mMatrix, [0.97, 0.38, 0.3]);
mMatrix = mat4.scale(mMatrix, [0.2, 0.2, 0.2]);
  drawSpherereflect(color);
  mMatrix = popMatrix(matrixStack);
 
  // refract 
  shaderProgramre = initShadersrefract();
  gl.useProgram(shaderProgramre);  
  gl.enable(gl.DEPTH_TEST);

  //get locations of attributes declared in the vertex shader
  aPositionLocationre = gl.getAttribLocation(shaderProgramre, "aPosition");
  uMMatrixLocationre = gl.getUniformLocation(shaderProgramre, "uMMatrix");
  uPMatrixLocationre = gl.getUniformLocation(shaderProgramre, "uPMatrix");
  uVMatrixLocationre = gl.getUniformLocation(shaderProgramre, "uVMatrix");
  aNormalLocationre = gl.getAttribLocation(shaderProgramre, "aNormal");
uEyePosLocationre = gl.getUniformLocation(shaderProgramre, "uEyePos");
uDiffuseTermLocationre = gl.getUniformLocation(shaderProgramre, "diffuseTerm");

//
 uColorLocationre = gl.getUniformLocation(shaderProgramre, "objColor");
  uLightPosLocationre = gl.getUniformLocation(shaderProgramre, "uLightPos");
  umaplocre=gl.getUniformLocation(shaderProgramre, "cubeMap");
  gl.uniform4fv(uLightPosLocationre,uLightPos);
//
gl.enableVertexAttribArray(aNormalLocationre);
  //enable the attribute arrays
  gl.enableVertexAttribArray(aPositionLocationre);

//set up the model matrix
  mat4.identity(mMatrix);

  // set up the view matrix, multiply into the modelview matrix
  mat4.identity(vMatrix);
  vMatrix = mat4.lookAt(eyePos, [0, 0, 0], [0, 1, 0], vMatrix);

  //set up projection matrix
  mat4.identity(pMatrix);
  mat4.perspective(60, 1.0, 0.01, 1000, pMatrix);

  mMatrix = mat4.rotate(mMatrix, degToRad(yAngle), [1, 0, 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(zAngle), [0, 1, 0]);

  pushMatrix(matrixStack, mMatrix);
  
  color = [1.0, 1.0, 1.0, 1.0];
   mMatrix = mat4.translate(mMatrix, [-1.0,0.5, 0.6]);
mMatrix = mat4.scale(mMatrix, [0.3, 0.7, 0.2]);
  drawCuberefract(color);
  mMatrix = popMatrix(matrixStack);
      animation = window.requestAnimationFrame(animate);
    };
    animate();
}



function webGLStart() {
  canvas = document.getElementById("ass");

  initGL(canvas);

  initSphereBuffer();
  sampleTexture = initTextures(textureFile);
  sampleTexture1 = initTextures(textureFile1);
  sampleTexturefence = initTextures(textureFilefence);
  sampleTextureface1 = initTextures(textureFileface1);
  sampleTextureface2 = initTextures(textureFileface2);
  sampleTextureface3 = initTextures(textureFileface3);
  sampleTextureface4 = initTextures(textureFileface4);
  sampleTextureface5 = initTextures(textureFileface5);
  sampleTextureface6 = initTextures(textureFileface6);
  initCubeBuffer();
   initObject();
  initCubeMap();
  drawScene();
}
