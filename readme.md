# 4D-demo 四维空间的透视投影

本项目是一个四维空间可视化的小尝试，利用四维透视投影的方法作出四维图形(线框和超立方体)的像。

### 设定

#### 坐标

- 摄影机和方块拥有一个四维坐标$(x,y,z,w)$
- 摄影机的坐标代表其投影点的坐标
- 使用坐标$(x,y,z,w)$代表四维超立方体$$\left[x-\dfrac{1}{2},x+\dfrac{1}{2}\right]\times \left[y-\dfrac{1}{2},y+\dfrac{1}{2}\right]\times\left[z-\dfrac{1}{2},z+\dfrac{1}{2}\right] \times\left[w,w+1\right]$$这里$x,y,z,w\in\mathbb{Z}$

#### 视线

使用球坐标计算视线，即将视线表示成四维矢量，具体为$$(\alpha,\beta,\gamma)\mapsto (\cos\gamma\cos\beta\cos\alpha,\cos\gamma\cos\beta\sin\alpha,\cos\gamma\sin\beta,\sin\gamma)$$其中$\alpha\in[0,2\pi],\quad\beta,\gamma\in\left[-\dfrac{\pi}{2},\dfrac{\pi}{2}\right]$

#### 移动与按键绑定

我们尝试推广三维游戏中的移动逻辑。这里给出三种不同的按键绑定方式以供选择

- 方式1，当视线矢量为$(\cos\gamma\cos\beta\cos\alpha,\cos\gamma\cos\beta\sin\alpha,\cos\gamma\sin\beta,\sin\gamma)$时
  - 按键`W/S`绑定矢量$(\cos\beta\cos\alpha,\cos\beta\sin\alpha,\sin\beta,0)$方向上的移动
  - 按键`A/D`绑定矢量$(-\sin\alpha,\cos\alpha,0,0)$方向上的移动，
  - 按键`Q/E`绑定矢量$(-\sin\beta\cos\alpha,-\sin\beta\sin\alpha,\cos\beta,0)$方向上的移动
  - 按键`Space/Shift`绑定矢量$(0,0,0,1)$方向上的移动。
- 方式2
  - 按键`W/S`绑定矢量$(\cos\alpha,\sin\alpha,0,0)$方向上的移动
  - 按键`A/D`绑定矢量$(-\sin\alpha,\cos\alpha,0,0)$方向上的移动，
  - 按键`Q/E`绑定矢量$(0,0,1,0)$方向上的移动
  - 按键`Space/Shift`绑定矢量$(0,0,0,1)$方向上的移动。
- 方式3
  - 按键`W/S`绑定矢量$(1,0,0,0)$方向上的移动
  - 按键`A/D`绑定矢量$(0,1,0,0)$方向上的移动，
  - 按键`Q/E`绑定矢量$(0,0,1,0)$方向上的移动
  - 按键`Space/Shift`绑定矢量$(0,0,0,1)$方向上的移动。

- 在所有方式中，W/A/Q/Space都绑定与该矢量同方向的移动，S/D/E/Shift绑定与对应矢量反方向的移动
- 摄影机沿着W/S键控制方向的移动速度为$4$个单位每秒，其他键位上的移动速度为$3$个单位每秒

#### 旋转视角

- 鼠标承担了两种视角旋转的职能：旋转四维空间中的视角和旋转三维视图，按一次`Alt`键在它们之间进行切换
- 旋转四维视角时，当鼠标左右移动对应$\alpha$角的变化，前后移动对应$\beta$角的变化，鼠标滚轮对应$\gamma$角的变化
- 旋转三维视角时按照`three.js`中的常见操作处理。

#### 摄影机

- 摄影机的坐标代表投影点的坐标，也就是"眼睛"的坐标
- 当摄影机的坐标为$(x,y,z,w)$时，其碰撞箱为一个四维立方体$$\left[x-0.4,x+0.4\right]\times\left[y-0.4,y+0.4\right]\times\left[z-0.4,z+0.4\right]\times[w-0.4,w+0.4]$$
- 摄影机在移动时，碰撞箱立方体不能和已有的方块重合，但是允许和线框重合。

#### 指令

- 按一次`/`，在页面左下角出现指令输入框

- `/setblock x y z w <blockname>`，表示在位置$(x,y,z,w)$放置一个超立方体，要求$x,y,z,w$都是整数，如果键入的$x,y,z,w$其中一个不是整数则不予执行
- `/teleport <location> <rotation>`，其中`<location>`是必须参数，以`x y z w`格式表示四维坐标，`<rotation>`为可选参数，代表视角，分别为$\alpha,\beta,\gamma$，**使用角度作为单位**。如果没有输入`<rotation>`则沿用摄影机传送前地视角。传送命令把摄影机传送到位置$(x,y,z,w)$，顺便指定传送后视线矢量。参数之间使用空格分割。
  - 例子：命令`/teleport 5 4 2 1 36 154 22`表示将摄影机传送至$(5,4,2,1)$，并设置视线方向角$\alpha=36\degree,\beta=154\degree,\gamma=22\degree$
- `/fill <location> <location> <blockname>`，其中两个`<location>`都是必须参数
- `/list`，获取当前放置的所有方块和它们的坐标

#### 超立方体与线框

我们使用这样的理念来对四维立方体进行建模。在三维空间中，一个立方体可以看成若干个正方形围成，推广到四维空间中，一个超立方体可以看成是多个三维正方体围成

- `tesseract`：一个四维超立方体，白色实心。
- `wireframe`：一个四维超立方体的线框，每根线是蓝色的。

- 渲染时，为了区分度，给实心的三维立方体(即tesseract)赋予黑色的线框。

### 想法

以下说说透视投影的想法

透视投影有几个基本要素，一个是投影点(“眼睛”所在位置)，一个是投影平面，一个是投影点到投影平面的距离(焦距)。确定出这几个之后，我们还要再投影平面上选取正交基底，以便能画到三维空间当中

如设定中所说，我们使用球坐标$$(\alpha,\beta,\gamma)\mapsto (\cos\gamma\cos\beta\cos\alpha,\cos\gamma\cos\beta\sin\alpha,\cos\gamma\sin\beta,\sin\gamma)$$来表示视线矢量$\mathbf{d}$，设$f$为焦距，$E$为投影点，那么$\mathbb{R}^4$中的投影超平面可以表示为$$\left\{\mathbf{x}\in\mathbb{R}^4 \mid \mathbf{d}\cdot(\mathbf{x}-\overrightarrow{OE})=f\right\}$$
在三维空间中，如果视线矢量为$\mathbf{d}$，一种在投影平面中选取正交基底$(\mathbf{u},\mathbf{v})$的方法是$$\begin{aligned}\mathbf{d}&=(\cos\beta\cos\alpha,\cos\beta\sin\alpha,\sin\beta)\\\mathbf{u}&=(\sin\alpha,-\cos\alpha,0)\\\mathbf{v}&=(-\sin\beta\cos\alpha,-\sin\beta\sin\alpha,\cos\beta)\end{aligned}$$那么推广到四维空间中，可以选取$$\begin{aligned}\mathbf{d}&=(\cos\gamma\cos\beta\cos\alpha,\cos\gamma\cos\beta\sin\alpha,\cos\gamma\sin\beta,\sin\gamma)\\\mathbf{u}&=(\sin\alpha,-\cos\alpha,0,0)\\\mathbf{v}&=(-\sin\beta\cos\alpha,-\sin\beta\sin\alpha,\cos\beta,0)\\\mathbf{w}&=(-\sin\gamma\cos\beta\cos\alpha,-\sin\gamma\cos\beta\sin\alpha,-\sin\gamma\sin\beta,\cos\gamma)\end{aligned}$$这样$(\mathbf{u},\mathbf{v},\mathbf{w})$构成投影超平面上的一组正交基底，并且$(\mathbf{d},\mathbf{u},\mathbf{v},\mathbf{w})$构成$\mathbb{R}^4$的一组正交基底

接下来推导坐标关系。由于我们已经有了$\mathbb{R}^4$的正交基底$(\mathbf{d},\mathbf{u},\mathbf{v},\mathbf{w})$，只要通过点乘就能得到一个向量在$(\mathbf{d},\mathbf{u},\mathbf{v},\mathbf{w})$这组基底下的坐标。

### 实际计算渲染

我们给出几个公式
记投影点$E$，焦距$f$，视线矢量$\mathbf{d}$

1. $\mathbb{R}^4$中的点的坐标到投影超平面坐标的映射，设点$\mathbf{x}\in\mathbb{R}^4$，则点$\mathbf{x}$在投影超平面的坐标$(x,y,z)$可按如下方法计算$$\begin{aligned}d&=\mathbf{d}\cdot(\mathbf{x}-\overrightarrow{OE})\\ x&=\frac{f}{d}\mathbf{u}\cdot(\mathbf{x}-\overrightarrow{OE})\\y&=\frac{f}{d}\mathbf{v}\cdot(\mathbf{x}-\overrightarrow{OE})\\z&=\frac{f}{d}\mathbf{w}\cdot(\mathbf{x}-\overrightarrow{OE})\end{aligned}$$注意：只能渲染在“面前”的点，即$d=\mathbf{d}\cdot(\mathbf{x}-\overrightarrow{OE})>f$的点
2. 线框的渲染方法：线框有$32$条边，将每条边的两个端点渲染出来，然后连接两个渲染后的端点。
3. 实心超立方体的渲染方法。把全部$16$个点渲染出来然后取凸包
