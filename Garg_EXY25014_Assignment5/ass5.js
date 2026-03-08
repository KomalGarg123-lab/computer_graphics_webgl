
var gl;
var shaderProgram;
var cameraLocation;
var lightLocation;
var canvasSizeLocation;
var enableShadowLocation;
var enableReflectionLocation;
cameraPos = [0.0, 0.0, 3.0];
lightPos = [3.0, 3.0, 3.0];
var enableShadow = 0.0;
var enableReflection = 0.0;
const vertexShaderCode = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition,0.0,1.0);
}`;

const fragShaderCode = `#version 300 es
precision mediump float;
out vec4 fragColor;
uniform vec3 cameraPos;
uniform vec3 lightPos;
uniform vec2 canvasSize;
uniform float enableShadow;
uniform float enableReflection;

struct Sphere {
  vec3 center;
  float radius;
  vec3 color;
};

struct Ray {
  vec3 origin;
  vec3 direction;
};

float intersectSphere(Ray ray, Sphere sphere) {
  vec3 oc = ray.origin - sphere.center;
  float a = dot(ray.direction, ray.direction);
  float b = 2.0 * dot(oc, ray.direction);
  float c = dot(oc, oc) - sphere.radius * sphere.radius;
  float discriminant = b * b - 4.0 * a * c;
  
  if (discriminant < 0.0) {
    return -1.0;
  }
  
  float t1 = (-b + sqrt(discriminant)) / (2.0 * a);
  float t2 = (-b - sqrt(discriminant)) / (2.0 * a);
  if(t1 > 0.0 && t2 > 0.0){
    return min(t1, t2);
  }
  else if(t1 > 0.0){
    return t1;
  }
  else if(t2 > 0.0){
    return t2;
  }
  return -1.0;
}


vec3 calculateColor(Ray ray, Sphere sphere, float t, Sphere spheres[7], int currentIndex, int depth) {
  vec3 p = ray.origin + t * ray.direction;
  vec3 N = normalize(p - sphere.center);
  vec3 L = normalize(lightPos - p);
  vec3 V = normalize(cameraPos - p);
  vec3 R_phong = normalize(reflect(-L, N));
  float shininess = 70.0;
  float specStrength = 0.5;
  float spec = pow(max(dot(V, R_phong), 0.0), shininess);
  vec3 specular = spec * vec3(1.0) * specStrength;
  float diff = max(dot(N, L), 0.0);
  vec3 diffuse = diff * sphere.color;
  float ka = 0.4;
  vec3 ambient = ka * sphere.color;

  vec3 toLight = lightPos - p;
  float lightDist = length(toLight);
  bool inShadow = false;
  
  if (enableShadow > 0.5 && lightDist > 0.001) {
    Ray shadowRay;
    shadowRay.origin = p + N * 0.001;
    shadowRay.direction = normalize(toLight);
    
    for (int i = 0; i < 7; i++) {
      if (i == currentIndex) continue;
      float shadowT = intersectSphere(shadowRay, spheres[i]);
      if (shadowT > 0.001 && shadowT < lightDist - 0.001) {
        inShadow = true;
        break;
      }
    }
  }

  vec3 localColor;
  if (inShadow) {
    localColor = ambient * 0.5;
  } else {
    localColor = ambient + diffuse + specular;
  }
  
  vec3 reflectedColor = vec3(0.0, 0.0, 0.0);
  
  if (enableReflection > 0.5 && depth > 0) {
   vec3 reflectDir1 = reflect(ray.direction, N);
    Ray reflectRay1;
    reflectRay1.origin = p + N * 0.001;
    reflectRay1.direction = normalize(reflectDir1);
    
    float reflectT1 = 1000000.0;
    int reflectIndex1 = -1;
    for (int i = 0; i < 7; i++) {
      if (i == currentIndex) continue;
      float t = intersectSphere(reflectRay1, spheres[i]);
      if (t > 0.001 && t < reflectT1) {
        reflectT1 = t;
        reflectIndex1 = i;
      }
    }
    
    if (reflectIndex1 >= 0) {
      vec3 p1 = reflectRay1.origin + reflectT1 * reflectRay1.direction;
      vec3 N1 = normalize(p1 - spheres[reflectIndex1].center);
      vec3 L1 = normalize(lightPos - p1);
      vec3 V1 = normalize(-reflectRay1.direction);
      vec3 R1_phong = normalize(reflect(-L1, N1));
      float spec1 = pow(max(dot(V1, R1_phong), 0.0), 70.0);
      float diff1 = max(dot(N1, L1), 0.0);
      vec3 ambient1 = spheres[reflectIndex1].color * 0.4;
      vec3 diffuse1 = diff1 * spheres[reflectIndex1].color;
      vec3 specular1 = spec1 * vec3(1.0) * 0.5;
      
      bool inShadow1 = false;
      if (enableShadow > 0.5) {
        vec3 toLight1 = lightPos - p1;
        float lightDist1 = length(toLight1);
        if (lightDist1 > 0.001) {
          Ray shadowRay1;
          shadowRay1.origin = p1 + N1 * 0.001;
          shadowRay1.direction = normalize(toLight1);
          for (int i = 0; i < 7; i++) {
            if (i == reflectIndex1) continue;
            float shadowT1 = intersectSphere(shadowRay1, spheres[i]);
            if (shadowT1 > 0.001 && shadowT1 < lightDist1 - 0.001) {
              inShadow1 = true;
              break;
            }
          }
        }
      }
      
      if (inShadow1) {
        reflectedColor = ambient1 * 0.5;
      } else {
        reflectedColor = ambient1 + diffuse1 + specular1;
      }
      
      if (depth > 1) {
        vec3 reflectDir2 = reflect(reflectRay1.direction, N1);
        Ray reflectRay2;
        reflectRay2.origin = p1 + N1 * 0.001;
        reflectRay2.direction = normalize(reflectDir2);
        
        float reflectT2 = 1000000.0;
        int reflectIndex2 = -1;
        for (int i = 0; i < 7; i++) {
          if (i == reflectIndex1) continue;
          float t = intersectSphere(reflectRay2, spheres[i]);
          if (t > 0.001 && t < reflectT2) {
            reflectT2 = t;
            reflectIndex2 = i;
          }
        }
        
        if (reflectIndex2 >= 0) {
          vec3 p2 = reflectRay2.origin + reflectT2 * reflectRay2.direction;
          vec3 N2 = normalize(p2 - spheres[reflectIndex2].center);
          vec3 L2 = normalize(lightPos - p2);
          float diff2 = max(dot(N2, L2), 0.0);
          vec3 ambient2 = spheres[reflectIndex2].color * 0.4;
          vec3 diffuse2 = diff2 * spheres[reflectIndex2].color;
          
          bool inShadow2 = false;
          if (enableShadow > 0.5) {
            vec3 toLight2 = lightPos - p2;
            float lightDist2 = length(toLight2);
            if (lightDist2 > 0.001) {
              Ray shadowRay2;
              shadowRay2.origin = p2 + N2 * 0.001;
              shadowRay2.direction = normalize(toLight2);
              for (int i = 0; i < 7; i++) {
                if (i == reflectIndex2) continue;
                float shadowT2 = intersectSphere(shadowRay2, spheres[i]);
                if (shadowT2 > 0.001 && shadowT2 < lightDist2 - 0.001) {
                  inShadow2 = true;
                  break;
                }
              }
            }
          }
          
          vec3 color2;
          if (inShadow2) {
            color2 = ambient2 * 0.5;
          } else {
            color2 = ambient2 + diffuse2;
          }
          reflectedColor = mix(reflectedColor, color2, 0.3);
        }
      }
    }
  }
  
  vec3 finalColor;
  if (enableReflection > 0.5) {
    if (length(reflectedColor) > 0.001) {
      float reflectivity = 0.3;
      finalColor = localColor + reflectedColor * reflectivity;
    } else {
      finalColor = localColor;
    }
    finalColor = clamp(finalColor, 0.0, 1.0);
  } else {
    finalColor = localColor;
  }
  
  return finalColor;
}

void main() {
  Sphere sphere[7];
  
  sphere[0].center = vec3(0.0,- 1.2, 0.0);
  sphere[0].radius = 0.7;
  sphere[0].color = vec3(0.0,0.70588235, 0.0);
  
  sphere[1].center = vec3(1.2, -0.9, -0.3);
  sphere[1].radius = 0.72;
  sphere[1].color = vec3(0.0, 0.49411764, 0.2745098);
  
  sphere[2].center = vec3(1.7, 0.4, -0.4);
  sphere[2].radius = 0.75;
  sphere[2].color = vec3(0.0, 0.58039, 0.58039);
  
  sphere[3].center = vec3(1.0, 1.6, -0.2);
  sphere[3].radius = 0.7;
  sphere[3].color = vec3(0.0, 0.341176, 0.6);
  
  sphere[4].center = vec3(-0.3, 1.8, -0.19);
  sphere[4].radius = 0.7;
  sphere[4].color = vec3(0.0,0.28235, 0.956862);
  
  sphere[5].center = vec3(-1.6, 1.4,-0.5);
  sphere[5].radius = 0.7;
  sphere[5].color = vec3(0.313725, 0.152941, 0.66274);
  
  sphere[6].center = vec3(-1.5, 0.5, -1.4);
  sphere[6].radius = 0.9;
  sphere[6].color = vec3(0.34901, 0.098039, 0.34901);
  
  Ray ray;
  ray.origin = cameraPos;
  vec2 screenPos = (gl_FragCoord.xy / canvasSize) * 2.0 - 1.0;
  screenPos.x *= canvasSize.x / canvasSize.y;
  ray.direction = normalize(vec3(screenPos, -1.0));
  
  float closestT = 1000000.0;
  int closestIndex = -1;
  
  for (int i = 0; i < 7; i++) {
    float t = intersectSphere(ray, sphere[i]);
    if (t > 0.0 && t < closestT) {
      closestT = t;
      closestIndex = i;
    }
  }
  
  if (closestIndex >= 0) {
    vec3 color = calculateColor(ray, sphere[closestIndex], closestT, sphere, closestIndex, 2);
    fragColor = vec4(color, 1.0);
  } else {
    fragColor = vec4(0.0, 0.0, 0.0, 1.0);
  }
}`;

function vertexShaderSetup(vertexShaderCode) {
  var shader = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(shader, vertexShaderCode);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    alert(gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

function fragmentShaderSetup(fragShaderCode) {
  var shader = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(shader, fragShaderCode);
  gl.compileShader(shader);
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
  gl.attachShader(shaderProgram, vertexShader);
  gl.attachShader(shaderProgram, fragmentShader);
  gl.linkProgram(shaderProgram);
  if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    console.log(gl.getShaderInfoLog(vertexShader));
    console.log(gl.getShaderInfoLog(fragmentShader));
  }
  gl.useProgram(shaderProgram);

  return shaderProgram;
}

function initGL(canvas) {
  try {
    gl = canvas.getContext("webgl2");
    if (!canvas.width || canvas.width === 0) canvas.width = 800;
    if (!canvas.height || canvas.height === 0) canvas.height = 600;
    gl.viewportWidth = canvas.width;
    gl.viewportHeight = canvas.height; 
  } catch (e) {}
  if (!gl) {
    alert("WebGL initialization failed");
  }
}

function drawScene() {
  gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
  gl.clearColor(0.0, 0.0, 0.0, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");
  gl.enableVertexAttribArray(aPositionLocation);
  const bufData = new Float32Array([-1, 1, 1, 1, -1, -1, -1, -1, 1, 1, 1, -1]);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, bufData, gl.STATIC_DRAW);
  gl.vertexAttribPointer(aPositionLocation, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}

function updateRenderingMode(shadow, reflection) {
  enableShadow = shadow ? 1.0 : 0.0;
  enableReflection = reflection ? 1.0 : 0.0;
  gl.uniform1f(enableShadowLocation, enableShadow);
  gl.uniform1f(enableReflectionLocation, enableReflection);
  drawScene();
}

function updateLightPosition(xValue) {
  lightPos[0] = parseFloat(xValue);
  gl.uniform3fv(lightLocation, lightPos);
  drawScene();
}

function webGLStart() {
  var canvas = document.getElementById("ass5");
  initGL(canvas); 
  shaderProgram = initShaders();
  cameraLocation = gl.getUniformLocation(shaderProgram, "cameraPos");
  lightLocation = gl.getUniformLocation(shaderProgram, "lightPos");
  canvasSizeLocation = gl.getUniformLocation(shaderProgram, "canvasSize");
  enableShadowLocation = gl.getUniformLocation(shaderProgram, "enableShadow");
  enableReflectionLocation = gl.getUniformLocation(shaderProgram, "enableReflection");
  gl.uniform3fv(cameraLocation, cameraPos);
  gl.uniform3fv(lightLocation, lightPos);
  gl.uniform2f(canvasSizeLocation, gl.viewportWidth, gl.viewportHeight);
  gl.uniform1f(enableShadowLocation, enableShadow);
  gl.uniform1f(enableReflectionLocation, enableReflection);
  
  document.getElementById("btnPhong").addEventListener("click", function() {
    updateRenderingMode(false, false);
  });
  
  document.getElementById("btnPhongReflection").addEventListener("click", function() {
    updateRenderingMode(false, true);
  });
  
  document.getElementById("btnPhongShadow").addEventListener("click", function() {
    updateRenderingMode(true, false);
  });
  
  document.getElementById("btnPhongReflectionShadow").addEventListener("click", function() {
    updateRenderingMode(true, true);
  });
  
  var lightSlider = document.getElementById("lightSlider");
  lightSlider.addEventListener("input", function() {
    updateLightPosition(this.value);
  });
  
  drawScene(); 
}