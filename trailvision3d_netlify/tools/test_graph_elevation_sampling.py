import tempfile,unittest
from pathlib import Path
import numpy as np
import rasterio
from rasterio.transform import from_origin
from prepare_graph_elevations import bilinear

class Sampling(unittest.TestCase):
    def sample(self,values,points):
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'test.tif'
            with rasterio.open(path,'w',driver='GTiff',width=2,height=2,count=1,dtype='float32',crs='EPSG:4326',transform=from_origin(15,51,1,1),nodata=-32767) as dst:dst.write(np.array(values,dtype='float32'),1)
            return bilinear(path,np.array(points))[0]
    def test_pixel_centres_and_linear_midpoint(self):
        np.testing.assert_allclose(self.sample([[100,200],[300,400]],[[15.5,50.5],[16,50],[16.5,49.5]]),[100,250,400])
    def test_unknown_and_outside_stay_unknown(self):
        self.assertTrue(np.isnan(self.sample([[100,-32767],[300,400]],[[16,50]]))[0])
        self.assertTrue(np.isnan(self.sample([[100,200],[300,400]],[[14,50]]))[0])
    def test_sea_level_is_a_valid_height(self):
        self.assertEqual(self.sample([[0,0],[0,0]],[[16,50]])[0],0)
if __name__=='__main__':unittest.main()
