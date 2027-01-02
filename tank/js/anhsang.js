// Ánh sáng và bóng đổ: bóng nắng hai tầng (gần thì nét và vẽ lại liên tục, xa thì vẽ sẵn cả bản đồ một lần), bóng mềm dần theo khoảng cách, bóng mây trôi, sương bắt nắng.
import * as THREE from 'three'; import { THAP, CAO } from './hinh.js';
const KX = 352; /* nửa bề ngang tầng xa, phủ trọn bản đồ ở mọi hướng nắng */
{ const C = THREE.ShaderChunk, xa = THAP ? 0 : 1;
  const ham = `
	float soBong( sampler2D m, vec2 uv, float z ) { return step( z, unpackRGBAToDepth( texture2D( m, uv ) ) ); }
	/* bốn điểm, nội suy đều */
	float bong4( sampler2D m, vec2 co, vec3 c ) { vec2 p = c.xy * co - .5, f = fract( p ), e = 1. / co, b = ( floor( p ) + .5 ) * e;
		return mix( mix( soBong( m, b, c.z ), soBong( m, b + vec2( e.x, 0. ), c.z ), f.x ), mix( soBong( m, b + vec2( 0., e.y ), c.z ), soBong( m, b + e, c.z ), f.x ), f.y ); }
	/* chín điểm, viền mượt không bậc thang; s là độ giãn, số lẻ */
	float bong9( sampler2D m, vec2 co, vec3 c, float s ) { vec2 p = c.xy * co / s, f = fract( p ), e = s / co, b = ( floor( p ) + .5 ) * e; vec3 x = vec3( 1. - f.x, 1., f.x );
		float a = 0.; a += ( 1. - f.y ) * dot( x, vec3( soBong( m, b - e, c.z ), soBong( m, b + vec2( 0., -e.y ), c.z ), soBong( m, b + vec2( e.x, -e.y ), c.z ) ) );
		a += dot( x, vec3( soBong( m, b - vec2( e.x, 0. ), c.z ), soBong( m, b, c.z ), soBong( m, b + vec2( e.x, 0. ), c.z ) ) );
		a += f.y * dot( x, vec3( soBong( m, b + vec2( -e.x, e.y ), c.z ), soBong( m, b + vec2( 0., e.y ), c.z ), soBong( m, b + e, c.z ) ) ); return a * .25; }
	${CAO ? `/* bóng mềm dần: vật chắn càng ở cao thì viền càng nhòe */
	float bongMem( sampler2D m, vec2 co, vec3 c ) { float a = bong9( m, co, c, 1. ); vec2 e = 4. / co; vec4 d = vec4( unpackRGBAToDepth( texture2D( m, c.xy + e ) ), unpackRGBAToDepth( texture2D( m, c.xy - e ) ), unpackRGBAToDepth( texture2D( m, c.xy + vec2( e.x, -e.y ) ) ), unpackRGBAToDepth( texture2D( m, c.xy + vec2( -e.x, e.y ) ) ) ), k = step( d, vec4( c.z ) ); float n = dot( k, vec4( 1. ) );
		if ( n < .5 || ( n > 3.5 && a < .01 ) ) return a; float cao = ( c.z - dot( k, d ) / n ) * 319.; return mix( a, bong9( m, co, c, 3. ), smoothstep( 1.5, 8., cao ) ); }` : ''}
	float bongNang() { float a = 1.; vec3 x = vDirectionalShadowCoord[ ${xa} ].xyz; DirectionalLightShadow D = directionalLightShadows[ ${xa} ]; float may = ${THAP ? '1.' : 'vDirectionalShadowCoord[ 1 ].w'}, k = 1.; x.z = x.z + D.shadowBias;
		${THAP ? '' : `vec3 g = vDirectionalShadowCoord[ 0 ].xyz; g.z += directionalLightShadows[ 0 ].shadowBias; vec2 r = abs( g.xy - .5 ) * 2.; k = g.z > 1. ? 1. : smoothstep( .84, .99, max( r.x, r.y ) );
		if ( k < 1. ) a = ${CAO ? 'bongMem( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, g )' : 'bong9( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, g, 1. )'};`}
		if ( k > 0. ) { vec2 r = abs( x.xy - .5 ); float b = max( r.x, r.y ) < .497 && x.z < 1. ? ${CAO ? 'bong9( directionalShadowMap[ 1 ], D.shadowMapSize, x, 1. )' : `bong4( directionalShadowMap[ ${xa} ], D.shadowMapSize, x )`} : 1.; a = mix( a, b, k ); }
		return a * may; }
`;
  const thay = (n, a, b) => { if (!C[n].includes(a)) throw new Error('Shader đổi: ' + n); C[n] = C[n].replace(a, () => b); };
  thay('shadowmap_pars_fragment', '\tvec2 cubeToUV(', '#if NUM_DIR_LIGHT_SHADOWS > 0\n' + ham + '#endif\n\tvec2 cubeToUV(');
  /* mây trôi: mảng râm rất mềm (mức Mượt bỏ qua cho nhẹ), tính ở từng đỉnh rồi gửi nhờ trong ô w (nắng chiếu song song nên w luôn là 1) */
  if (!THAP) thay('shadowmap_vertex', '\t#if NUM_POINT_LIGHT_SHADOWS > 0', `\t#if NUM_DIR_LIGHT_SHADOWS > 0
	{ float mk = directionalLightShadows[ ${xa} ].shadowIntensity, mt = directionalLightShadows[ ${xa} ].shadowRadius; if ( mk > 0. ) { vec2 q = vDirectionalShadowCoord[ ${xa} ].xy * 21. + vec2( mt, mt * .6 ); q += .9 * sin( q.yx * 1.27 + vec2( .4, 1.9 ) ); float n = sin( q.x ) * sin( q.y * .93 + 1. ) + .35 * sin( q.x * 2.1 - q.y * 1.7 ); vDirectionalShadowCoord[ ${xa} ].w = 1. - mk * smoothstep( .1, .9, n ); } }
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0`);
  /* chỉ có một mặt trời là đèn số 0; đèn thứ hai nếu có chỉ để giữ bản bóng tầng xa nên không tính sáng */
  { const a = C.lights_fragment_begin, i = a.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = a.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); if (i < 0 || j < 0) throw new Error('Shader đổi: đèn'); C.lights_fragment_begin = a.slice(0, i) + `#if defined( USE_SHADOWMAP ) && defined( RE_Direct ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLight directionalLight = directionalLights[ 0 ]; getDirectionalLightInfo( directionalLight, directLight ); if ( directionalLightShadows[ ${xa} ].shadowIntensity < 0. ) { float ua = smoothstep( .1, .8, dot( geometryNormal, ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ) ); material.diffuseColor *= 1. - .22 * ua;
	#ifdef STANDARD
	material.roughness = mix( material.roughness, max( .42, material.roughness * .72 ), ua );
	#endif
	}
	if ( receiveShadow && dot( geometryNormal, directLight.direction ) > ${THAP ? '0.' : '-.35'} ) directLight.color *= bongNang();
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#else
` + a.slice(i, j) + '#endif\n' + a.slice(j); }
  C.shadowmask_pars_fragment = 'float getShadowMask() {\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n return receiveShadow ? bongNang() : 1.;\n#else\n return 1.;\n#endif\n}';
  /* sương bắt nắng: nhìn về phía mặt trời thì màn sương sáng và ấm lên */
  thay('fog_fragment', 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `vec3 mauSuong = fogColor;
	#if defined( RE_Direct ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	{ float hg = max( 0., dot( - geometryViewDir, directionalLights[ 0 ].direction ) ); hg *= hg; hg *= hg; mauSuong += directionalLights[ 0 ].color * ( .012 + .05 * hg ) * hg; }
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, mauSuong, fogFactor );`); }

export class NangXa { constructor(sc, nang, troi) { Object.assign(this, { sc, nang, troi, cu: 0, xong: false, gio: 0 }); if (THAP) { this.l = nang; nang.castShadow = true; } else { this.l = new THREE.DirectionalLight(0, 0); this.l.castShadow = true; sc.add(this.l, this.l.target); }
    const s = this.l.shadow; s.mapSize.setScalar(THAP ? 1536 : 2048); s.autoUpdate = false; s.normalBias = .32; s.bias = -.0006; s.radius = 0; this.rt = new THREE.WebGLRenderTarget(4, 4); this.cam = new THREE.PerspectiveCamera(10, 1, .1, .2); }
  /* đổi bản đồ hay thời tiết: đặt lại hướng nắng, màu đất hắt lên, độ râm của mây */
  dat(d, K, thoi) { const L = d.huong, s = this.l.shadow, c = s.camera, doc = KX * L.y + 34; Object.assign(c, { left: -KX, right: KX, top: doc, bottom: -doc, near: 1, far: 1000 }); c.updateProjectionMatrix(); this.l.target.position.set(0, 6, 0); this.l.position.copy(this.l.target.position).addScaledVector(L, 500); this.l.target.updateMatrixWorld(); s.intensity = { dep: .34, dem: .25, mua: -1 }[thoi] || 0; /* âm là trời mưa: mặt ngửa lên trời bị ướt */ this.d = d; this.xong = false; d.bongDo = 0;
    const g = this.troi.groundColor.set(0x8a7a58); if (K.do) g.lerp(new THREE.Color(0xb0603a), K.do * .55); else g.lerp(new THREE.Color(0x869050), .35 * (K.pho || K.mo || K.thanh ? 0 : 1)); }
  /* vẽ bóng cả bản đồ vào tầng xa. Chỉ vẽ cảnh đứng yên, cây dùng dáng nhẹ; có nhà sập cây đổ thì lát sau mới vẽ lại */
  buoc(rd) { const { d } = this; if (!d) return false; const t0 = performance.now(); this.gio += Math.min(.1, (t0 - (this.t0 || t0)) / 1000); this.t0 = t0; this.l.shadow.radius = this.gio * .022; if (this.xong && !(d.bongDo && performance.now() - d.bongDo > 2600 && performance.now() - this.cu > 9000)) return false; this.xong = true; this.cu = performance.now(); d.bongDo = 0;
    const an = [], doi = []; for (const o of this.sc.children) if (o !== d.nhom && !o.isLight && o.visible) { o.visible = false; an.push(o); } for (const k of d.khucCay || []) k.m.forEach((m, i) => { if (m && !k.nhe) { doi.push([m, m.geometry]); m.geometry = k.n[i]; } }); for (const o of d.lod || []) { doi.push([o]); o.cu = [o.gan.visible, o.xa.visible]; o.gan.visible = false; o.xa.visible = true; }
    const g = this.nang.shadow, cu = g.autoUpdate, can = rd.shadowMap.needsUpdate, t = rd.getRenderTarget(); if (!THAP) g.autoUpdate = g.needsUpdate = false; this.l.shadow.needsUpdate = true; rd.shadowMap.needsUpdate = true; this.cam.position.set(0, -500, 0); this.cam.rotation.set(-1.57, 0, 0); this.cam.updateMatrixWorld(); rd.setRenderTarget(this.rt); rd.render(this.sc, this.cam); rd.setRenderTarget(t); if (!THAP) { g.autoUpdate = cu; rd.shadowMap.needsUpdate = can; }
    for (const o of an) o.visible = true; for (const [o, h] of doi) if (h) o.geometry = h; else [o.gan.visible, o.xa.visible] = o.cu; return true; }
}
/* bóng người kiểu capsule: một vệt mềm ngả theo nắng, cho lính ở ngoài tầm bóng nét; cả trận chỉ tốn một lần vẽ */
export class BongNguoi { constructor(sc) { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#000'); g.addColorStop(.45, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const h = new THREE.PlaneGeometry(1, 1); h.rotateX(-Math.PI / 2); h.translate(0, 0, .5); this.m = new THREE.InstancedMesh(h, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 120); this.m.frustumCulled = false; this.m.count = 0; this.m.renderOrder = 2; sc.add(this.m); this.a = new THREE.Matrix4(); }
  buoc(T, D, cam, gan, manh) { const { m, a } = this, L = D.huong, n = Math.hypot(L.x, L.z), sx = -L.x / n, sz = -L.z / n, cot = Math.min(2, n / L.y); let k = 0; m.material.opacity = manh; for (const l of T?.linh || []) { if (k >= 120) break; if (!l.song || l.xe || l.cg || l.vang) continue; const e = Math.hypot(l.x - cam.position.x, l.z - cam.position.z); if (e < gan || e > 190) continue; const dai = (l.tu === 2 ? .5 : l.tu ? 1.2 : 1.75) * cot + .5, r = l.tu === 2 ? 1.1 : .75, y = D.caoXe(l.x, l.z) + .06, dy = D.cao(l.x + sx * dai, l.z + sz * dai) - D.cao(l.x, l.z); a.set(sz * r, 0, sx * dai, l.x - sx * .25, 0, 1, dy, y, -sx * r, 0, sz * dai, l.z - sz * .25, 0, 0, 0, 1); m.setMatrixAt(k++, a); } m.count = k; if (k) m.instanceMatrix.needsUpdate = true; } }

