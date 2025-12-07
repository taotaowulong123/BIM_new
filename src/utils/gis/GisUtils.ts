
import { Matrix4, Vector3 } from "three";
import { Ellipsoid } from "./Ellipsoid";


export class GisUtils {

    public static ECEFtoWGS84(x: number, y: number, z: number) {

        const a = 6378137.0;  // WGS84椭球长半轴
        const f = 1.0 / 298.257223563;  // WGS84椭球扁率

        const e2 = 2 * f - f * f;
        const epsilon = 1e-10;  // 用于判断收敛的阈值
        let lat = 0;
        let lon = Math.atan2(y, x);

        let phi = Math.atan2(z, Math.sqrt(x * x + y * y));
        let N = 0;
        let prevPhi = 0;

        do {
            prevPhi = phi;
            N = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2);
            phi = Math.atan2(z + e2 * N * Math.sin(phi), Math.sqrt(x ** 2 + y ** 2));
        } while (Math.abs(phi - prevPhi) > epsilon);

        const alt = Math.sqrt(x ** 2 + y ** 2) / Math.cos(phi) - N;

        const latitude = (phi * 180) / Math.PI;
        const longitude = (lon * 180) / Math.PI;

        return { latitude: latitude, longitude: longitude, alt: alt };
    }


    public static EastNorthUpToFixedFrame(origin: Vector3, ellipsoid: Ellipsoid = Ellipsoid.Wgs84): Matrix4 {
        var firstAxis = "east";
        var secondAxis = "north";
        return this.LocalFrameToFixedFrame(origin, ellipsoid, firstAxis, secondAxis);
    }


    private static LocalFrameToFixedFrame(origin: Vector3, ellipsoid: Ellipsoid, firstAxis: string, secondAxis: string): Matrix4 {
        var thirdAxis = this.VectorProductLocalFrame.get(firstAxis).get(secondAxis);
        let scratchFirstCartesian: Vector3 = null;
        let scratchSecondCartesian: Vector3 = null;
        let scratchThirdCartesian: Vector3 = null;
        if (Math.abs(origin.x) < 1e-14 && Math.abs(origin.y) < 1e-14) {
            // almost zero
            var sign = 0;
            if (origin.z > 0) sign = 1;
            else if (origin.z < 0) sign = -1;
            if (!this.DegeneratePositionLocalFrame.has(firstAxis)) {
                return;
            }
            if (!this.DegeneratePositionLocalFrame.has(secondAxis)) {
                return;
            }
            scratchFirstCartesian = this.DegeneratePositionLocalFrame.get(firstAxis);
            if (firstAxis != "east" && firstAxis != "west") {
                scratchFirstCartesian = scratchFirstCartesian.clone().multiplyScalar(sign);
            }
            scratchSecondCartesian = this.DegeneratePositionLocalFrame.get(secondAxis);
            if (secondAxis != "east" && secondAxis != "west") {
                scratchSecondCartesian = scratchSecondCartesian.clone().multiplyScalar(sign);
            }
            scratchThirdCartesian = this.DegeneratePositionLocalFrame.get(thirdAxis);
            if (thirdAxis != "east" && thirdAxis != "west") {
                scratchThirdCartesian = scratchThirdCartesian.clone().multiplyScalar(sign);
            }
        }
        else {
            if (ellipsoid == null) {
                ellipsoid = Ellipsoid.Wgs84;
            }
            this.ScratchCalculateCartesian["up"] = ellipsoid.GeodeticSurfaceNormal(origin);
            this.ScratchCalculateCartesian["east"] = (new Vector3(-origin.y, origin.x, 0.0)).normalize();
            this.ScratchCalculateCartesian["north"] = this.ScratchCalculateCartesian["up"].clone().cross(this.ScratchCalculateCartesian["east"])
            this.ScratchCalculateCartesian["down"] =
                this.ScratchCalculateCartesian["up"].clone().multiplyScalar(-1);
            this.ScratchCalculateCartesian["west"] =
                this.ScratchCalculateCartesian["east"].clone().multiplyScalar(-1);
            this.ScratchCalculateCartesian["south"] =
                this.ScratchCalculateCartesian["north"].clone().multiplyScalar(-1);
            scratchFirstCartesian = this.ScratchCalculateCartesian[firstAxis];
            scratchSecondCartesian = this.ScratchCalculateCartesian[secondAxis];
            scratchThirdCartesian = this.ScratchCalculateCartesian[thirdAxis];
        }
        return new Matrix4
            (
                scratchFirstCartesian.x, scratchSecondCartesian.x, scratchThirdCartesian.x, origin.x,
                scratchFirstCartesian.y, scratchSecondCartesian.y, scratchThirdCartesian.y, origin.y,
                scratchFirstCartesian.z, scratchSecondCartesian.z, scratchThirdCartesian.z, origin.z,
                0, 0, 0, 1

            );
    }


    private static _VectorProductLocalFrame: Map<string, Map<string, string>>

    private static get VectorProductLocalFrame() {
        if (!this._VectorProductLocalFrame) {
            this._VectorProductLocalFrame = new Map<string, Map<string, string>>()
            let up = new Map<string, string>()
            up.set("south", "east"); up.set("north", "west"); up.set("west", "south"); up.set("east", "north")
            this._VectorProductLocalFrame.set("up", up)

            let down = new Map<string, string>()
            down.set("south", "west"); down.set("north", "east"); down.set("west", "north"); down.set("east", "south")
            this._VectorProductLocalFrame.set("down", down)

            let south = new Map<string, string>()
            south.set("up", "west"); south.set("down", "east"); south.set("west", "down"); south.set("east", "up")
            this._VectorProductLocalFrame.set("south", south)

            let north = new Map<string, string>()
            north.set("up", "east"); north.set("down", "west"); north.set("west", "up"); north.set("east", "down")
            this._VectorProductLocalFrame.set("north", north)

            let west = new Map<string, string>()
            west.set("up", "north"); west.set("down", "south"); west.set("north", "down"); west.set("south", "up")
            this._VectorProductLocalFrame.set("west", west)

            let east = new Map<string, string>()
            east.set("up", "south"); east.set("down", "north"); east.set("north", "up"); east.set("south", "down")
            this._VectorProductLocalFrame.set("east", east)
        }
        return this._VectorProductLocalFrame
    }


    private static _DegeneratePositionLocalFrame: Map<string, Vector3>

    private static get DegeneratePositionLocalFrame(): Map<string, Vector3> {
        if (!this._DegeneratePositionLocalFrame) {
            this._DegeneratePositionLocalFrame = new Map<string, Vector3>()

            this._DegeneratePositionLocalFrame.set("north", new Vector3(-1, 0, 0))
            this._DegeneratePositionLocalFrame.set("east", new Vector3(0, 1, 0))
            this._DegeneratePositionLocalFrame.set("up", new Vector3(0, 0, 1))
            this._DegeneratePositionLocalFrame.set("south", new Vector3(1, 0, 0))
            this._DegeneratePositionLocalFrame.set("west", new Vector3(0, -1, 0))
            this._DegeneratePositionLocalFrame.set("down", new Vector3(0, 0, -1))

        }
        return this._DegeneratePositionLocalFrame
    }

    private static _ScratchCalculateCartesian: Map<string, Vector3>

    private static get ScratchCalculateCartesian() {
        if (!this._ScratchCalculateCartesian) {
            this._ScratchCalculateCartesian = new Map<string, Vector3>()

            this._ScratchCalculateCartesian.set("north", new Vector3())
            this._ScratchCalculateCartesian.set("east", new Vector3())
            this._ScratchCalculateCartesian.set("up", new Vector3())
            this._ScratchCalculateCartesian.set("south", new Vector3())
            this._ScratchCalculateCartesian.set("west", new Vector3())
            this._ScratchCalculateCartesian.set("down", new Vector3())

        }
        return this._ScratchCalculateCartesian
    }


    public static inverseMatrix4 (value:Matrix4):Matrix4 {
        let matrix=value.elements
        var src0 = matrix[0];
        var src1 = matrix[4];
        var src2 = matrix[8];
        var src3 = matrix[12];
        var src4 = matrix[1];
        var src5 = matrix[5];
        var src6 = matrix[9];
        var src7 = matrix[13];
        var src8 = matrix[2];
        var src9 = matrix[6];
        var src10 = matrix[10];
        var src11 = matrix[14];
        var src12 = matrix[3];
        var src13 = matrix[7];
        var src14 = matrix[11];
        var src15 = matrix[15];
      
        // calculate pairs for first 8 elements (cofactors)
        var tmp0 = src10 * src15;
        var tmp1 = src11 * src14;
        var tmp2 = src9 * src15;
        var tmp3 = src11 * src13;
        var tmp4 = src9 * src14;
        var tmp5 = src10 * src13;
        var tmp6 = src8 * src15;
        var tmp7 = src11 * src12;
        var tmp8 = src8 * src14;
        var tmp9 = src10 * src12;
        var tmp10 = src8 * src13;
        var tmp11 = src9 * src12;
      
        // calculate first 8 elements (cofactors)
        var dst0 =
          tmp0 * src5 +
          tmp3 * src6 +
          tmp4 * src7 -
          (tmp1 * src5 + tmp2 * src6 + tmp5 * src7);
        var dst1 =
          tmp1 * src4 +
          tmp6 * src6 +
          tmp9 * src7 -
          (tmp0 * src4 + tmp7 * src6 + tmp8 * src7);
        var dst2 =
          tmp2 * src4 +
          tmp7 * src5 +
          tmp10 * src7 -
          (tmp3 * src4 + tmp6 * src5 + tmp11 * src7);
        var dst3 =
          tmp5 * src4 +
          tmp8 * src5 +
          tmp11 * src6 -
          (tmp4 * src4 + tmp9 * src5 + tmp10 * src6);
        var dst4 =
          tmp1 * src1 +
          tmp2 * src2 +
          tmp5 * src3 -
          (tmp0 * src1 + tmp3 * src2 + tmp4 * src3);
        var dst5 =
          tmp0 * src0 +
          tmp7 * src2 +
          tmp8 * src3 -
          (tmp1 * src0 + tmp6 * src2 + tmp9 * src3);
        var dst6 =
          tmp3 * src0 +
          tmp6 * src1 +
          tmp11 * src3 -
          (tmp2 * src0 + tmp7 * src1 + tmp10 * src3);
        var dst7 =
          tmp4 * src0 +
          tmp9 * src1 +
          tmp10 * src2 -
          (tmp5 * src0 + tmp8 * src1 + tmp11 * src2);
      
        // calculate pairs for second 8 elements (cofactors)
        tmp0 = src2 * src7;
        tmp1 = src3 * src6;
        tmp2 = src1 * src7;
        tmp3 = src3 * src5;
        tmp4 = src1 * src6;
        tmp5 = src2 * src5;
        tmp6 = src0 * src7;
        tmp7 = src3 * src4;
        tmp8 = src0 * src6;
        tmp9 = src2 * src4;
        tmp10 = src0 * src5;
        tmp11 = src1 * src4;
      
        // calculate second 8 elements (cofactors)
        var dst8 =
          tmp0 * src13 +
          tmp3 * src14 +
          tmp4 * src15 -
          (tmp1 * src13 + tmp2 * src14 + tmp5 * src15);
        var dst9 =
          tmp1 * src12 +
          tmp6 * src14 +
          tmp9 * src15 -
          (tmp0 * src12 + tmp7 * src14 + tmp8 * src15);
        var dst10 =
          tmp2 * src12 +
          tmp7 * src13 +
          tmp10 * src15 -
          (tmp3 * src12 + tmp6 * src13 + tmp11 * src15);
        var dst11 =
          tmp5 * src12 +
          tmp8 * src13 +
          tmp11 * src14 -
          (tmp4 * src12 + tmp9 * src13 + tmp10 * src14);
        var dst12 =
          tmp2 * src10 +
          tmp5 * src11 +
          tmp1 * src9 -
          (tmp4 * src11 + tmp0 * src9 + tmp3 * src10);
        var dst13 =
          tmp8 * src11 +
          tmp0 * src8 +
          tmp7 * src10 -
          (tmp6 * src10 + tmp9 * src11 + tmp1 * src8);
        var dst14 =
          tmp6 * src9 +
          tmp11 * src11 +
          tmp3 * src8 -
          (tmp10 * src11 + tmp2 * src8 + tmp7 * src9);
        var dst15 =
          tmp10 * src10 +
          tmp4 * src8 +
          tmp9 * src9 -
          (tmp8 * src9 + tmp11 * src10 + tmp5 * src8);
      
        // calculate determinant
        var det = src0 * dst0 + src1 * dst1 + src2 * dst2 + src3 * dst3;
      
        let newM4=new Matrix4()
        let result=newM4.elements
        // if (Math.abs(det) < CesiumMath.EPSILON21) {
        //   // Special case for a zero scale matrix that can occur, for example,
        //   // when a model's node has a [0, 0, 0] scale.
        //   result[0] = 0.0;
        //   result[1] = 0.0;
        //   result[2] = 0.0;
        //   result[3] = 0.0;
        //   result[4] = 0.0;
        //   result[5] = 0.0;
        //   result[6] = 0.0;
        //   result[7] = 0.0;
        //   result[8] = 0.0;
        //   result[9] = 0.0;
        //   result[10] = 0.0;
        //   result[11] = 0.0;
        //   result[12] = -matrix[12];
        //   result[13] = -matrix[13];
        //   result[14] = -matrix[14];
        //   result[15] = 1.0;
        //   return newM4;
      
         
        // }
      
        // calculate matrix inverse
        det = 1.0 / det;
      
        result[0] = dst0 * det;
        result[1] = dst1 * det;
        result[2] = dst2 * det;
        result[3] = dst3 * det;
        result[4] = dst4 * det;
        result[5] = dst5 * det;
        result[6] = dst6 * det;
        result[7] = dst7 * det;
        result[8] = dst8 * det;
        result[9] = dst9 * det;
        result[10] = dst10 * det;
        result[11] = dst11 * det;
        result[12] = dst12 * det;
        result[13] = dst13 * det;
        result[14] = dst14 * det;
        result[15] = dst15 * det;
        return newM4;
      };
}