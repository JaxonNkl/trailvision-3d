import tempfile
import unittest
from pathlib import Path
import numpy as np
import rasterio
from rasterio.transform import from_origin
from prepare_region_elevations import sample_grid, mosaic_heights, geoid_heights

class SamplingTests(unittest.TestCase):
    def test_pixel_centre_and_missing_values(self):
        grid=np.array([[2600., 2610.],[2620.,2630.]])
        transform=from_origin(0,2,1,1)
        values=sample_grid(grid,transform,np.array([[.5,1.5],[1.,1.],[9.,9.]]))
        self.assertEqual(values[0],2600.)
        self.assertEqual(values[1],2615.)
        self.assertTrue(np.isnan(values[2]))
        grid[1,1]=np.nan
        self.assertTrue(np.isnan(sample_grid(grid,transform,np.array([[1.,1.]]))[0]))

    def test_degree_seam_uses_neighbour_tile(self):
        with tempfile.TemporaryDirectory() as temp:
            paths=[]
            for column in range(2):
                path=Path(temp)/f'tile{column}.tif'
                with rasterio.open(path,'w',driver='GTiff',width=2,height=2,count=1,dtype='float32',crs='EPSG:4326',transform=from_origin(column,1,.5,.5),nodata=-32767) as dst:
                    dst.write(np.full((2,2),1000+column*100,dtype='float32'),1)
                paths.append(path)
            points=np.array([[.99,.5],[1.,.5],[1.01,.5]])
            values,used=mosaic_heights(paths,points)
            np.testing.assert_allclose(values,[1048.,1050.,1052.],atol=.01)
            self.assertEqual(len(used),2)
            missing,_=mosaic_heights(paths[:1],points)
            self.assertTrue(np.isnan(missing).any())

    def test_geoid_window_retains_geographic_transform(self):
        with tempfile.TemporaryDirectory() as temp:
            path=Path(temp)/'geoid.tif'
            grid=np.arange(10000,dtype='float32').reshape(100,100)
            transform=from_origin(0,100,1,1)
            with rasterio.open(path,'w',driver='GTiff',width=100,height=100,count=1,dtype='float32',crs='EPSG:4326',transform=transform) as dst:dst.write(grid,1)
            points=np.array([[40.5,49.5],[41.2,48.3]])
            np.testing.assert_allclose(geoid_heights(path,points),sample_grid(grid,transform,points))

if __name__=='__main__':unittest.main()
