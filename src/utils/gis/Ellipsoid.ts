import { Vector3 } from "three"

export class Ellipsoid
{

    public  Radii :Vector3

    public  RadiiSquared :Vector3

    public  RadiiToTheFourth :Vector3

    public  OneOverRadii :Vector3

    public  OneOverRadiiSquared:Vector3

    public  MinimumRadius: number

    public  MaximumRadius: number

    public  CenterToleranceSquared : number

    public  SquaredXOverSquaredZ : number

   
    constructor( x:number,  y:number,  z:number)
    {
        this.Radii = new Vector3(x, y, z);
        this.RadiiSquared = new Vector3(x * x, y * y, z * z);
        this.RadiiToTheFourth = new Vector3(x * x * x * x, y * y * y * y, z * z * z * z);
        this.OneOverRadii = new Vector3(
            x == 0.0 ? 0.0 : 1.0 /x,
            y == 0.0 ? 0.0 : 1.0 /y,
            z == 0.0 ? 0.0 : 1.0 /z
        );
        this.OneOverRadiiSquared = new Vector3(
            x == 0.0 ? 0.0 : 1.0 / (x*x),
            y == 0.0 ? 0.0 : 1.0 / (y*y),
            z == 0.0 ? 0.0 : 1.0 / (z*z)
        );
        this.MinimumRadius =Math.min(x,y,z)
        this.MaximumRadius =Math.max(x,y,z)
        this.CenterToleranceSquared = 0.1;

        if (this.RadiiSquared.z != 0.0)
        {
            this.SquaredXOverSquaredZ =  this.RadiiSquared.x /  this.RadiiSquared.z;
        }
    }

    public  GeodeticSurfaceNormal(pnt:Vector3):Vector3
    {
        let res =pnt.clone().multiply(this.OneOverRadiiSquared) ;
        return  res.normalize()
    }
    /// <summary>
    /// Converts the provided cartesian to cartographic representation.
    /// The cartesian is undefined at the center of the ellipsoid.
    /// </summary>
    /// <param name="xyz"></param>
    /// <returns></returns>
    public  CartesianToCartographic(xyz:Vector3):Vector3
    {

        let p =Ellipsoid.ScaleToGeodeticSurface(xyz, this.OneOverRadii,  this.OneOverRadiiSquared,  this.CenterToleranceSquared);
        if (!p) return p;
        let n = this.GeodeticSurfaceNormal(p);
        let h = xyz.clone().sub(p);

        let longitude = Math.atan2(n.y, n.x);
        let latitude = Math.asin(n.z);

        let heitDot =  h.clone().dot(xyz)
        let heitSign = 0.0;
        if (heitDot > 0)
        {
            heitSign = 1.0;
        }
        else if (heitDot < 0)
        {
            heitSign = -1.0;
        }
        let height = heitSign * h.length();
        return new Vector3(longitude, latitude, height);
    }

    /// <summary>
    /// Scales the provided Cartesian position along the geodetic surface normal
    /// so that it is on the surface of this ellipsoid.If the position is
    /// at the center of the ellipsoid, this function returns undefined.
    /// </summary>
    /// <param name="cartesian">The Cartesian position to scale.</param>
    /// <param name="oneOverRadii">One over radii of the ellipsoid.</param>
    /// <param name="oneOverRadiiSquared">One over radii squared of the ellipsoid.</param>
    /// <param name="centerToleranceSquared">Tolerance for closeness to the center.</param>
    /// <returns></returns>
    private static  ScaleToGeodeticSurface(cartesian:Vector3,
         oneOverRadii:Vector3,oneOverRadiiSquared: Vector3, 
         centerToleranceSquared:number):Vector3
    {

        let positionX = cartesian.x;
        let positionY = cartesian.y;
        let positionZ = cartesian.z;

        let oneOverRadiiX = oneOverRadii.x;
        let oneOverRadiiY = oneOverRadii.y;
        let oneOverRadiiZ = oneOverRadii.z;

        let x2 = positionX * positionX * oneOverRadiiX * oneOverRadiiX;
        let y2 = positionY * positionY * oneOverRadiiY * oneOverRadiiY;
        let z2 = positionZ * positionZ * oneOverRadiiZ * oneOverRadiiZ;

        // Compute the squared ellipsoid norm.
        let squaredNorm = x2 + y2 + z2;
        let ratio = Math.sqrt(1.0 / squaredNorm);

        // As an initial approximation, assume that the radial intersection is the projection point.
        let intersection = cartesian.clone().multiplyScalar(ratio);

        // If the position is near the center, the iteration will not converge.
        if (squaredNorm < centerToleranceSquared)
        {
            return Number.isNaN(ratio) ? new Vector3() : intersection;
        }

        let oneOverRadiiSquaredX = oneOverRadiiSquared.x;
        let oneOverRadiiSquaredY = oneOverRadiiSquared.y;
        let oneOverRadiiSquaredZ = oneOverRadiiSquared.z;

        // Use the gradient at the intersection point in place of the true unit normal.
        // The difference in magnitude will be absorbed in the multiplier.
        let gradient = new Vector3(
            intersection.x * oneOverRadiiSquaredX * 2.0,
            intersection.y * oneOverRadiiSquaredY * 2.0,
            intersection.z * oneOverRadiiSquaredZ * 2.0
            );

        // Compute the initial guess at the normal vector multiplier, lambda.
        let lambda = (1.0 - ratio) * cartesian.length() / (0.5 * gradient.length());
        let correction = 0.0;

        let xMultiplier;
        let yMultiplier;
        let zMultiplier;
        let func;
        do
        {
            lambda -= correction;

            xMultiplier = 1.0 / (1.0 + lambda * oneOverRadiiSquaredX);
            yMultiplier = 1.0 / (1.0 + lambda * oneOverRadiiSquaredY);
            zMultiplier = 1.0 / (1.0 + lambda * oneOverRadiiSquaredZ);

            let xMultiplier2 = xMultiplier * xMultiplier;
            let yMultiplier2 = yMultiplier * yMultiplier;
            let zMultiplier2 = zMultiplier * zMultiplier;

            let xMultiplier3 = xMultiplier2 * xMultiplier;
            let yMultiplier3 = yMultiplier2 * yMultiplier;
            let zMultiplier3 = zMultiplier2 * zMultiplier;

            func = x2 * xMultiplier2 + y2 * yMultiplier2 + z2 * zMultiplier2 - 1.0;

            // "denominator" here refers to the use of this expression in the velocity and acceleration
            // computations in the sections to follow.
            let denominator = x2 * xMultiplier3 * oneOverRadiiSquaredX + y2 * yMultiplier3 * oneOverRadiiSquaredY + z2 * zMultiplier3 * oneOverRadiiSquaredZ;

            let derivative = -2.0 * denominator;

            correction = func / derivative;
        } while (Math.abs(func) > 1e-12); // CesiumMath.EPSILON12

        return new Vector3(positionX * xMultiplier, positionY * yMultiplier, positionZ * zMultiplier);

    }

    public static Wgs84  = new Ellipsoid(
        6378137.0, 6378137.0, 6356752.3142451793);
}