import {GeometryInstance,GroundPolylineGeometry,Cartesian3,ColorGeometryInstanceAttribute,Color,GroundPolylinePrimitive,PolylineColorAppearance} from 'cesium';
export function addRestrictionOverlay(viewer:any,rows:any[]){
 const instances=rows.flatMap(row=>row.paths.map((path:number[][])=>new GeometryInstance({geometry:new GroundPolylineGeometry({positions:path.map(p=>Cartesian3.fromDegrees(p[0],p[1])),width:5}),attributes:{color:ColorGeometryInstanceAttribute.fromColor(Color.fromCssColorString(row.kind==='closed'?'#ef937a':'#edc77b'))}})));
 return instances.length?viewer.scene.groundPrimitives.add(new GroundPolylinePrimitive({geometryInstances:instances,appearance:new PolylineColorAppearance(),asynchronous:true})):undefined;
}
